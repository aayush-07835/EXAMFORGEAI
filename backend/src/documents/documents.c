#include "examforge.h"
#include <ctype.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <zip.h>
#include <libxml/parser.h>
#include <libxml/tree.h>
#ifdef _WIN32
#include <process.h>
#else
#include <sys/wait.h>
#include <unistd.h>
#endif

#define EXTRACTED_TEXT_LIMIT (2U * 1024U * 1024U)

void document_sanitize_name(const char *input,char *output,size_t cap){
  if(cap==0)return;
  size_t n=0;const char *base=input?input:"document";for(const char *p=base;*p;p++)if(*p=='/'||*p=='\\')base=p+1;
  for(const unsigned char *p=(const unsigned char*)base;*p&&n+1<cap&&n<120;p++){unsigned char ch=*p;if(isalnum(ch)||ch=='-'||ch=='_'||ch=='.')output[n++]=(char)ch;else if(ch==' '&&n>0&&output[n-1]!='_')output[n++]='_';}
  while(n>0&&(output[n-1]=='.'||output[n-1]==' '))n--;
  if(n==0){const char *fallback="document";n=strlen(fallback);if(n>=cap)n=cap-1;memcpy(output,fallback,n);}output[n]='\0';
}

bool document_validate_magic(const char *path,const char *extension,size_t *file_size){
  FILE *f=fopen(path,"rb");if(!f)return false;if(fseek(f,0,SEEK_END)!=0){fclose(f);return false;}long size=ftell(f);if(size<=0||fseek(f,0,SEEK_SET)!=0){fclose(f);return false;}unsigned char b[8]={0};size_t n=fread(b,1,sizeof(b),f);fclose(f);if(file_size)*file_size=(size_t)size;
  if(strcmp(extension,"pdf")==0)return n>=5&&memcmp(b,"%PDF-",5)==0;
  if(strcmp(extension,"docx")==0)return n>=4&&b[0]=='P'&&b[1]=='K'&&b[2]==3&&b[3]==4;
  if(strcmp(extension,"txt")==0){if(n==0)return false;for(size_t i=0;i<n;i++)if(b[i]==0)return false;return true;}
  return false;
}

typedef struct {char *data;size_t len;size_t cap;bool failed;} text_builder;
static bool append_text(text_builder *b,const char *s,size_t n){if(n==0||b->failed)return !b->failed;if(b->len+n>EXTRACTED_TEXT_LIMIT){b->failed=true;return false;}if(b->len+n+1>b->cap){size_t cap=b->cap?b->cap:4096;while(cap<b->len+n+1)cap*=2;char *p=(char*)realloc(b->data,cap);if(!p){b->failed=true;return false;}b->data=p;b->cap=cap;}memcpy(b->data+b->len,s,n);b->len+=n;b->data[b->len]='\0';return true;}

static bool extract_txt(const char *path,text_builder *b){FILE *f=fopen(path,"rb");if(!f)return false;char buf[16384];size_t n;while((n=fread(buf,1,sizeof(buf),f))>0){if(!append_text(b,buf,n))break;}bool ok=!ferror(f)&&!b->failed;fclose(f);return ok;}

static bool extract_pdf(const char *path,const char *output){
#ifdef _WIN32
  intptr_t rc=_spawnlp(_P_WAIT,"pdftotext","pdftotext","-enc","UTF-8","-nopgbrk",path,output,NULL);return rc==0;
#else
  pid_t pid=fork();if(pid<0)return false;if(pid==0){execlp("pdftotext","pdftotext","-enc","UTF-8","-nopgbrk",path,output,(char*)NULL);_exit(127);}int status=0;return waitpid(pid,&status,0)==pid&&WIFEXITED(status)&&WEXITSTATUS(status)==0;
#endif
}

static bool walk_xml(xmlNode *node,text_builder *b){for(xmlNode *cur=node;cur;cur=cur->next){if(cur->type==XML_TEXT_NODE&&cur->parent&&xmlStrEqual(cur->parent->name,BAD_CAST"t")){int text_len=xmlStrlen(cur->content);if(text_len>0&&!append_text(b,(const char*)cur->content,(size_t)text_len))return false;}if(cur->type==XML_ELEMENT_NODE&&xmlStrEqual(cur->name,BAD_CAST"p")){if(b->len&&b->data[b->len-1]!='\n')if(!append_text(b,"\n",1))return false;}if(cur->children&&!walk_xml(cur->children,b))return false;}return true;}

static bool extract_docx(const char *path,text_builder *b){
  int err=0;zip_t *archive=zip_open(path,ZIP_RDONLY,&err);if(!archive)return false;zip_stat_t st;zip_stat_init(&st);bool ok=zip_stat(archive,"word/document.xml",ZIP_FL_ENC_GUESS,&st)==0&&st.size>0&&st.size<=16U*1024U*1024U;
  char *xml=NULL;zip_file_t *file=NULL;if(ok){xml=(char*)malloc((size_t)st.size+1);file=zip_fopen(archive,"word/document.xml",ZIP_FL_UNCHANGED);ok=xml&&file;}
  if(ok){zip_int64_t got=zip_fread(file,xml,st.size);ok=got==(zip_int64_t)st.size;xml[st.size]='\0';}
  if(file)zip_fclose(file);
  zip_close(archive);
  if(!ok){free(xml);return false;}
  xmlDoc *doc=xmlReadMemory(xml,(int)st.size,"document.xml",NULL,XML_PARSE_NONET|XML_PARSE_NOERROR|XML_PARSE_NOWARNING|XML_PARSE_COMPACT);free(xml);if(!doc)return false;
  xmlNode *root=xmlDocGetRootElement(doc);ok=root&&walk_xml(root,b)&&!b->failed;xmlFreeDoc(doc);return ok;
}

bool document_extract(const char *path,const char *extension,char **text,size_t *text_len,char *error,size_t error_cap){
  *text=NULL;*text_len=0;size_t size=0;if(!document_validate_magic(path,extension,&size)){snprintf(error,error_cap,"Uploaded content does not match a supported %s document",extension);return false;}
  text_builder b={0};bool ok=false;
  if(strcmp(extension,"txt")==0)ok=extract_txt(path,&b);
  else if(strcmp(extension,"docx")==0)ok=extract_docx(path,&b);
  else if(strcmp(extension,"pdf")==0){char out[1024];snprintf(out,sizeof(out),"%s.txt",path);ok=extract_pdf(path,out);if(ok)ok=extract_txt(out,&b);remove(out);}
  if(!ok){free(b.data);snprintf(error,error_cap,"Document is corrupt, unreadable, or exceeds the 2 MiB extracted-text limit");return false;}
  if(b.len==0){free(b.data);snprintf(error,error_cap,"Document contains no extractable text");return false;}
  b.data[b.len]='\0';*text=b.data;*text_len=b.len;return true;
}
