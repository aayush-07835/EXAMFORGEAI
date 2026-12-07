#include "examforge.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static cJSON *make_bank(sqlite3 *db,const char *id,const char *user_id,bool with_questions){
  sqlite3_stmt *st=NULL;
  const char *sql="SELECT id,title,subject,topic,source_file_name,source_file_type,question_type,difficulty,question_count,include_answers,include_explanations,credit_cost,created_at FROM question_banks WHERE id=? AND user_id=?";
  if(sqlite3_prepare_v2(db,sql,-1,&st,NULL)!=SQLITE_OK)return NULL;
  sqlite3_bind_text(st,1,id,-1,SQLITE_TRANSIENT);sqlite3_bind_text(st,2,user_id,-1,SQLITE_TRANSIENT);
  cJSON *bank=NULL;
  if(sqlite3_step(st)==SQLITE_ROW){
    bank=cJSON_CreateObject();
    cJSON_AddStringToObject(bank,"id",(const char*)sqlite3_column_text(st,0));cJSON_AddStringToObject(bank,"title",(const char*)sqlite3_column_text(st,1));cJSON_AddStringToObject(bank,"subject",(const char*)sqlite3_column_text(st,2));cJSON_AddStringToObject(bank,"topic",(const char*)sqlite3_column_text(st,3));cJSON_AddStringToObject(bank,"sourceFileName",(const char*)sqlite3_column_text(st,4));cJSON_AddStringToObject(bank,"sourceFileType",(const char*)sqlite3_column_text(st,5));cJSON_AddStringToObject(bank,"questionType",(const char*)sqlite3_column_text(st,6));cJSON_AddStringToObject(bank,"difficulty",(const char*)sqlite3_column_text(st,7));cJSON_AddNumberToObject(bank,"questionCount",sqlite3_column_int(st,8));cJSON_AddBoolToObject(bank,"includeAnswers",sqlite3_column_int(st,9)!=0);cJSON_AddBoolToObject(bank,"includeExplanations",sqlite3_column_int(st,10)!=0);cJSON_AddNumberToObject(bank,"creditCost",sqlite3_column_int(st,11));cJSON_AddStringToObject(bank,"createdAt",(const char*)sqlite3_column_text(st,12));
  }
  sqlite3_finalize(st);if(!bank||!with_questions)return bank;
  bool show_answers=cJSON_IsTrue(cJSON_GetObjectItemCaseSensitive(bank,"includeAnswers"));bool show_explanations=cJSON_IsTrue(cJSON_GetObjectItemCaseSensitive(bank,"includeExplanations"));
  cJSON *questions=cJSON_CreateArray();
  if(sqlite3_prepare_v2(db,"SELECT id,format,marks,difficulty,prompt,correct_option_id,model_answer,explanation,topic_tag FROM questions WHERE bank_id=? ORDER BY ordinal",-1,&st,NULL)==SQLITE_OK){
    sqlite3_bind_text(st,1,id,-1,SQLITE_TRANSIENT);
    while(sqlite3_step(st)==SQLITE_ROW){
      const char *qid=(const char*)sqlite3_column_text(st,0);cJSON *q=cJSON_CreateObject();
      cJSON_AddStringToObject(q,"id",qid);cJSON_AddStringToObject(q,"format",(const char*)sqlite3_column_text(st,1));cJSON_AddNumberToObject(q,"marks",sqlite3_column_int(st,2));cJSON_AddStringToObject(q,"difficulty",(const char*)sqlite3_column_text(st,3));cJSON_AddStringToObject(q,"prompt",(const char*)sqlite3_column_text(st,4));cJSON_AddStringToObject(q,"topicTag",(const char*)sqlite3_column_text(st,8));
      sqlite3_stmt *os=NULL;cJSON *options=cJSON_CreateArray();
      if(sqlite3_prepare_v2(db,"SELECT id,label,text FROM question_options WHERE question_id=? ORDER BY ordinal",-1,&os,NULL)==SQLITE_OK){sqlite3_bind_text(os,1,qid,-1,SQLITE_TRANSIENT);while(sqlite3_step(os)==SQLITE_ROW){cJSON *o=cJSON_CreateObject();cJSON_AddStringToObject(o,"id",(const char*)sqlite3_column_text(os,0));cJSON_AddStringToObject(o,"label",(const char*)sqlite3_column_text(os,1));cJSON_AddStringToObject(o,"text",(const char*)sqlite3_column_text(os,2));cJSON_AddItemToArray(options,o);}}sqlite3_finalize(os);
      if(cJSON_GetArraySize(options)>0)cJSON_AddItemToObject(q,"options",options);else cJSON_Delete(options);
      if(show_answers){const unsigned char *v=sqlite3_column_text(st,5);if(v)cJSON_AddStringToObject(q,"correctOptionId",(const char*)v);v=sqlite3_column_text(st,6);if(v)cJSON_AddStringToObject(q,"modelAnswer",(const char*)v);}
      if(show_explanations){const unsigned char *v=sqlite3_column_text(st,7);if(v)cJSON_AddStringToObject(q,"explanation",(const char*)v);}
      cJSON_AddItemToArray(questions,q);
    }
  }sqlite3_finalize(st);cJSON_AddItemToObject(bank,"questions",questions);return bank;
}

static bool extract_id(struct mg_str uri,const char *prefix,char *out,size_t cap){
  size_t n=strlen(prefix);if(uri.len<=n||memcmp(uri.buf,prefix,n)!=0)return false;size_t len=uri.len-n;if(len>=cap)return false;for(size_t i=0;i<len;i++)if(uri.buf[n+i]=='/'||uri.buf[n+i]=='?')return false;memcpy(out,uri.buf+n,len);out[len]='\0';return true;
}

static void list_banks(app_context *app,struct mg_connection *c,struct mg_http_message *hm,const auth_identity *identity){
  char q[256]={0},subject[200]={0},type[40]={0},sort[40]={0},limitbuf[20]={0};(void)mg_http_get_var(&hm->query,"q",q,sizeof(q));(void)mg_http_get_var(&hm->query,"subject",subject,sizeof(subject));(void)mg_http_get_var(&hm->query,"questionType",type,sizeof(type));(void)mg_http_get_var(&hm->query,"sort",sort,sizeof(sort));
  int limit=50;if(mg_http_get_var(&hm->query,"limit",limitbuf,sizeof(limitbuf))>0){int parsed=atoi(limitbuf);if(parsed>0&&parsed<=100)limit=parsed;}
  const char *order=strcmp(sort,"oldest")==0?"ASC":strcmp(sort,"most_questions")==0?"DESC":"DESC";
  char sql[1200];(void)snprintf(sql,sizeof(sql),"SELECT id FROM question_banks WHERE user_id=? AND (?='' OR title LIKE ? OR subject LIKE ? OR topic LIKE ? OR source_file_name LIKE ?) AND (?='' OR subject=?) AND (?='' OR question_type=?) ORDER BY %s%s LIMIT ?",strcmp(sort,"most_questions")==0?"question_count":"created_at",order);
  sqlite3_stmt *st=NULL;cJSON *data=cJSON_CreateObject(),*banks=cJSON_CreateArray();
  if(sqlite3_prepare_v2(app->db,sql,-1,&st,NULL)==SQLITE_OK){int i=1;sqlite3_bind_text(st,i++,identity->user_id,-1,SQLITE_TRANSIENT);sqlite3_bind_text(st,i++,q,-1,SQLITE_TRANSIENT);char pattern[260];(void)snprintf(pattern,sizeof(pattern),"%%%s%%",q);for(int j=0;j<4;j++)sqlite3_bind_text(st,i++,pattern,-1,SQLITE_TRANSIENT);sqlite3_bind_text(st,i++,subject,-1,SQLITE_TRANSIENT);sqlite3_bind_text(st,i++,subject,-1,SQLITE_TRANSIENT);sqlite3_bind_text(st,i++,type,-1,SQLITE_TRANSIENT);sqlite3_bind_text(st,i++,type,-1,SQLITE_TRANSIENT);sqlite3_bind_int(st,i,limit);
    while(sqlite3_step(st)==SQLITE_ROW){const char *id=(const char*)sqlite3_column_text(st,0);cJSON *b=make_bank(app->db,id,identity->user_id,false);if(b){cJSON_DeleteItemFromObject(b,"questions");cJSON_AddItemToArray(banks,b);}}
  }
  sqlite3_finalize(st);cJSON_AddItemToObject(data,"banks",banks);cJSON_AddNullToObject(data,"nextCursor");api_reply(c,200,NULL,"Question banks retrieved",data);
}

void handle_library(app_context *app,struct mg_connection *c,struct mg_http_message *hm,const auth_identity *identity){
  if(mg_strcmp(hm->uri,mg_str("/api/v1/library/banks"))==0&&mg_strcmp(hm->method,mg_str("GET"))==0){list_banks(app,c,hm,identity);return;}
  char id[128];
  if(extract_id(hm->uri,"/api/v1/library/banks/",id,sizeof(id))){
    if(mg_strcmp(hm->method,mg_str("GET"))==0){cJSON *bank=make_bank(app->db,id,identity->user_id,true);if(!bank){api_reply(c,404,"BANK_NOT_FOUND","Question bank not found",NULL);return;}cJSON *data=cJSON_CreateObject();cJSON_AddItemToObject(data,"bank",bank);api_reply(c,200,NULL,"Question bank retrieved",data);return;}
    if(mg_strcmp(hm->method,mg_str("DELETE"))==0){sqlite3_stmt *st=NULL;bool ok=sqlite3_prepare_v2(app->db,"DELETE FROM question_banks WHERE id=? AND user_id=?",-1,&st,NULL)==SQLITE_OK;if(ok){sqlite3_bind_text(st,1,id,-1,SQLITE_TRANSIENT);sqlite3_bind_text(st,2,identity->user_id,-1,SQLITE_TRANSIENT);ok=sqlite3_step(st)==SQLITE_DONE&&sqlite3_changes(app->db)==1;}sqlite3_finalize(st);if(!ok){api_reply(c,404,"BANK_NOT_FOUND","Question bank not found",NULL);return;}cJSON *data=cJSON_CreateObject();cJSON_AddStringToObject(data,"deletedId",id);api_reply(c,200,NULL,"Question bank deleted",data);return;}
  }
  if(extract_id(hm->uri,"/api/v1/questions/",id,sizeof(id))&&mg_strcmp(hm->method,mg_str("GET"))==0){
    sqlite3_stmt *st=NULL;char bank_id[128]={0};if(sqlite3_prepare_v2(app->db,"SELECT bank_id FROM questions WHERE id=?",-1,&st,NULL)==SQLITE_OK){sqlite3_bind_text(st,1,id,-1,SQLITE_TRANSIENT);if(sqlite3_step(st)==SQLITE_ROW)snprintf(bank_id,sizeof(bank_id),"%s",sqlite3_column_text(st,0));}sqlite3_finalize(st);
    cJSON *bank=bank_id[0]?make_bank(app->db,bank_id,identity->user_id,true):NULL;if(!bank){api_reply(c,404,"QUESTION_NOT_FOUND","Question not found",NULL);return;}cJSON *all=cJSON_DetachItemFromObjectCaseSensitive(bank,"questions");cJSON *q=NULL;for(int i=0;i<cJSON_GetArraySize(all);i++){cJSON *item=cJSON_GetArrayItem(all,i);if(strcmp(json_string(item,"id"),id)==0){q=cJSON_Duplicate(item,true);break;}}cJSON_Delete(all);cJSON_Delete(bank);if(!q){api_reply(c,404,"QUESTION_NOT_FOUND","Question not found",NULL);return;}cJSON *data=cJSON_CreateObject();cJSON_AddItemToObject(data,"question",q);api_reply(c,200,NULL,"Question retrieved",data);return;
  }
  api_reply(c,404,"NOT_FOUND","Library endpoint not found",NULL);
}
