#include "examforge.h"
#include <assert.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <zip.h>

static int read_balance(sqlite3 *db,const char *user){sqlite3_stmt *st=NULL;int balance=-1;assert(sqlite3_prepare_v2(db,"SELECT balance FROM credits WHERE user_id=?",-1,&st,NULL)==SQLITE_OK);sqlite3_bind_text(st,1,user,-1,SQLITE_TRANSIENT);if(sqlite3_step(st)==SQLITE_ROW)balance=sqlite3_column_int(st,0);sqlite3_finalize(st);return balance;}

static void test_document_extraction(void){
  const char *txt_path="examforge_unit.txt",*docx_path="examforge_unit.docx",*pdf_path="examforge_unit.pdf",*bad_path="examforge_unit_bad.pdf";
  FILE *f=fopen(txt_path,"wb");assert(f);assert(fwrite("Readable TXT study notes",1,24,f)==24);fclose(f);
  char *text=NULL;size_t len=0;char error[256];assert(document_extract(txt_path,"txt",&text,&len,error,sizeof(error)));assert(len==24&&strstr(text,"study notes"));free(text);text=NULL;
  f=fopen(bad_path,"wb");assert(f);fwrite("%PDF-not-a-real-pdf",1,19,f);fclose(f);assert(!document_extract(bad_path,"pdf",&text,&len,error,sizeof(error)));
  f=fopen(pdf_path,"wb");assert(f);long offsets[6]={0};
  const char *stream="BT /F1 12 Tf 72 720 Td (Hello PDF) Tj ET";
  fputs("%PDF-1.4\n",f);offsets[1]=ftell(f);fputs("1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",f);offsets[2]=ftell(f);fputs("2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n",f);offsets[3]=ftell(f);fputs("3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >> endobj\n",f);offsets[4]=ftell(f);fprintf(f,"4 0 obj << /Length %u >> stream\n%s\nendstream endobj\n",(unsigned)strlen(stream),stream);offsets[5]=ftell(f);fputs("5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",f);long xref=ftell(f);fputs("xref\n0 6\n0000000000 65535 f \n",f);for(int i=1;i<=5;i++)fprintf(f,"%010ld 00000 n \n",offsets[i]);fprintf(f,"trailer << /Size 6 /Root 1 0 R >>\nstartxref\n%ld\n%%%%EOF\n",xref);fclose(f);
  assert(document_extract(pdf_path,"pdf",&text,&len,error,sizeof(error)));assert(strstr(text,"Hello PDF"));free(text);text=NULL;
  int zip_error=0;zip_t *archive=zip_open(docx_path,ZIP_CREATE|ZIP_TRUNCATE,&zip_error);assert(archive);const char *xml="<?xml version=\"1.0\"?><w:document xmlns:w=\"http://schemas.openxmlformats.org/wordprocessingml/2006/main\"><w:body><w:p><w:r><w:t>Hello DOCX</w:t></w:r></w:p></w:body></w:document>";zip_source_t *source=zip_source_buffer(archive,xml,strlen(xml),0);assert(source);assert(zip_file_add(archive,"word/document.xml",source,ZIP_FL_ENC_UTF_8)>=0);assert(zip_close(archive)==0);
  assert(document_extract(docx_path,"docx",&text,&len,error,sizeof(error)));assert(strstr(text,"Hello DOCX"));free(text);
  remove(txt_path);remove(docx_path);remove(pdf_path);remove(bad_path);
}

int main(void){
  sqlite3 *db=NULL;assert(sqlite3_open(":memory:",&db)==SQLITE_OK);char error[256];assert(database_migrate(db,error,sizeof(error)));
  assert(db_exec(db,"INSERT INTO users(id,full_name,email,password_hash) VALUES('u1','Student','s@example.com','hash'); INSERT INTO credits(user_id,balance) VALUES('u1',500);"));
  assert(read_balance(db,"u1")==500);
  assert(!credits_debit(db,"u1",501,"generation","g1","gen1"));assert(read_balance(db,"u1")==500);
  assert(credits_debit(db,"u1",125,"generation","g2","gen2"));assert(read_balance(db,"u1")==375);
  assert(credits_debit(db,"u1",125,"generation","g2","gen2"));assert(read_balance(db,"u1")==375);
  assert(!credits_debit(db,"u1",126,"generation","g2","gen2"));assert(read_balance(db,"u1")==375);
  assert(credits_refund(db,"u1",125,"generation_refund","g2","refund2"));assert(read_balance(db,"u1")==500);
  assert(credits_refund(db,"u1",125,"generation_refund","g2","refund2"));assert(read_balance(db,"u1")==500);
  char passhash[256];assert(password_hash("correct-horse-battery",passhash,sizeof(passhash)));assert(password_verify("correct-horse-battery",passhash));assert(!password_verify("incorrect",passhash));
  char id[64];assert(secure_random_id(id,sizeof(id),"test_"));assert(strncmp(id,"test_",5)==0);
  char safe_name[128];document_sanitize_name("..\\..\\private folder\\notes.txt",safe_name,sizeof(safe_name));assert(strcmp(safe_name,"notes.txt")==0);
  test_document_extraction();
  sqlite3_close(db);puts("backend unit tests passed");return 0;
}
