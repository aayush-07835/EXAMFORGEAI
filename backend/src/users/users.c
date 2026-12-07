#include "examforge.h"
#include <openssl/crypto.h>
#include <stdio.h>
#include <string.h>

static cJSON *load_user(sqlite3 *db,const char *id){
  sqlite3_stmt *st=NULL;cJSON *u=NULL;
  if(sqlite3_prepare_v2(db,"SELECT u.id,u.full_name,u.email,u.institution,u.target_exam,u.created_at,c.balance FROM users u JOIN credits c ON c.user_id=u.id WHERE u.id=?",-1,&st,NULL)==SQLITE_OK){
    sqlite3_bind_text(st,1,id,-1,SQLITE_TRANSIENT);
    if(sqlite3_step(st)==SQLITE_ROW){u=cJSON_CreateObject();cJSON_AddStringToObject(u,"id",(const char*)sqlite3_column_text(st,0));cJSON_AddStringToObject(u,"fullName",(const char*)sqlite3_column_text(st,1));cJSON_AddStringToObject(u,"email",(const char*)sqlite3_column_text(st,2));cJSON_AddStringToObject(u,"institution",(const char*)sqlite3_column_text(st,3));cJSON_AddStringToObject(u,"targetExam",(const char*)sqlite3_column_text(st,4));cJSON_AddStringToObject(u,"memberSince",(const char*)sqlite3_column_text(st,5));cJSON_AddStringToObject(u,"planName","Academic Standard");cJSON_AddNumberToObject(u,"credits",sqlite3_column_int(st,6));}
  }sqlite3_finalize(st);return u;
}

static cJSON *load_preferences(sqlite3 *db,const char *user_id){
  sqlite3_stmt *st=NULL;cJSON *p=NULL;
  if(sqlite3_prepare_v2(db,"SELECT practice_reminders,weekly_summary,low_credit_alerts,reduced_motion,compact_density FROM user_preferences WHERE user_id=?",-1,&st,NULL)==SQLITE_OK){sqlite3_bind_text(st,1,user_id,-1,SQLITE_TRANSIENT);if(sqlite3_step(st)==SQLITE_ROW){p=cJSON_CreateObject();cJSON_AddBoolToObject(p,"practiceReminders",sqlite3_column_int(st,0)!=0);cJSON_AddBoolToObject(p,"weeklySummary",sqlite3_column_int(st,1)!=0);cJSON_AddBoolToObject(p,"lowCreditAlerts",sqlite3_column_int(st,2)!=0);cJSON_AddBoolToObject(p,"reducedMotion",sqlite3_column_int(st,3)!=0);cJSON_AddBoolToObject(p,"compactDensity",sqlite3_column_int(st,4)!=0);}}
  sqlite3_finalize(st);return p;
}

static bool has_only_preference_fields(cJSON *obj){
  static const char *keys[]={"practiceReminders","weeklySummary","lowCreditAlerts","reducedMotion","compactDensity"};
  for(cJSON *item=obj?obj->child:NULL;item;item=item->next){bool found=false;for(size_t i=0;i<sizeof(keys)/sizeof(keys[0]);i++)if(strcmp(item->string,keys[i])==0){found=true;break;}if(!found||!cJSON_IsBool(item))return false;}return obj&&cJSON_IsObject(obj);
}

void handle_users(app_context *app,struct mg_connection *c,struct mg_http_message *hm,const auth_identity *identity){
  if(mg_strcmp(hm->uri,mg_str("/api/v1/users/me"))==0&&mg_strcmp(hm->method,mg_str("GET"))==0){cJSON *data=cJSON_CreateObject();cJSON *u=load_user(app->db,identity->user_id);if(!u){cJSON_Delete(data);api_reply(c,404,"USER_NOT_FOUND","User account not found",NULL);return;}cJSON_AddItemToObject(data,"user",u);api_reply(c,200,NULL,"Profile retrieved",data);return;}
  if(mg_strcmp(hm->uri,mg_str("/api/v1/users/profile"))==0&&mg_strcmp(hm->method,mg_str("PUT"))==0){
    cJSON *req=json_parse_body(hm);const char *name=json_string(req,"fullName"),*institution=json_string(req,"institution"),*target=json_string(req,"targetExam");
    if(!name||strlen(name)<2||strlen(name)>120||!institution||strlen(institution)>200||!target||strlen(target)>200){cJSON_Delete(req);api_reply(c,400,"VALIDATION_ERROR","Profile fields are invalid",NULL);return;}
    sqlite3_stmt *st=NULL;bool ok=sqlite3_prepare_v2(app->db,"UPDATE users SET full_name=?,institution=?,target_exam=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",-1,&st,NULL)==SQLITE_OK;
    if(ok){sqlite3_bind_text(st,1,name,-1,SQLITE_TRANSIENT);sqlite3_bind_text(st,2,institution,-1,SQLITE_TRANSIENT);sqlite3_bind_text(st,3,target,-1,SQLITE_TRANSIENT);sqlite3_bind_text(st,4,identity->user_id,-1,SQLITE_TRANSIENT);ok=sqlite3_step(st)==SQLITE_DONE&&sqlite3_changes(app->db)==1;}sqlite3_finalize(st);cJSON_Delete(req);
    if(!ok){api_reply(c,500,"DATABASE_ERROR","Profile update failed",NULL);return;}cJSON *data=cJSON_CreateObject();cJSON_AddItemToObject(data,"user",load_user(app->db,identity->user_id));api_reply(c,200,NULL,"Profile updated",data);return;
  }
  if(mg_strcmp(hm->uri,mg_str("/api/v1/users/password"))==0&&mg_strcmp(hm->method,mg_str("PUT"))==0){
    cJSON *req=json_parse_body(hm);const char *current=json_string(req,"currentPassword"),*next=json_string(req,"newPassword");
    if(!current||!next||strlen(current)>256||strlen(next)<8||strlen(next)>256){cJSON_Delete(req);api_reply(c,400,"VALIDATION_ERROR","New password must contain at least 8 characters",NULL);return;}
    sqlite3_stmt *st=NULL;char old_hash[256]={0};bool exists=false;
    if(sqlite3_prepare_v2(app->db,"SELECT password_hash FROM users WHERE id=?",-1,&st,NULL)==SQLITE_OK){sqlite3_bind_text(st,1,identity->user_id,-1,SQLITE_TRANSIENT);if(sqlite3_step(st)==SQLITE_ROW){snprintf(old_hash,sizeof(old_hash),"%s",sqlite3_column_text(st,0));exists=true;}}sqlite3_finalize(st);
    if(!exists||!password_verify(current,old_hash)){OPENSSL_cleanse(old_hash,sizeof(old_hash));cJSON_Delete(req);api_reply(c,401,"INVALID_PASSWORD","Current password is incorrect",NULL);return;}OPENSSL_cleanse(old_hash,sizeof(old_hash));
    char new_hash[256];if(!password_hash(next,new_hash,sizeof(new_hash))){cJSON_Delete(req);api_reply(c,400,"VALIDATION_ERROR","New password does not meet password requirements",NULL);return;}
    bool ok=db_exec(app->db,"BEGIN IMMEDIATE");
    if(ok&&sqlite3_prepare_v2(app->db,"UPDATE users SET password_hash=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",-1,&st,NULL)==SQLITE_OK){sqlite3_bind_text(st,1,new_hash,-1,SQLITE_TRANSIENT);sqlite3_bind_text(st,2,identity->user_id,-1,SQLITE_TRANSIENT);ok=sqlite3_step(st)==SQLITE_DONE;}else ok=false;sqlite3_finalize(st);st=NULL;
    if(ok&&sqlite3_prepare_v2(app->db,"UPDATE sessions SET revoked_at=? WHERE user_id=? AND id<>? AND revoked_at IS NULL",-1,&st,NULL)==SQLITE_OK){sqlite3_bind_int64(st,1,unix_time_now());sqlite3_bind_text(st,2,identity->user_id,-1,SQLITE_TRANSIENT);sqlite3_bind_text(st,3,identity->session_id,-1,SQLITE_TRANSIENT);ok=sqlite3_step(st)==SQLITE_DONE;}else if(ok)ok=false;sqlite3_finalize(st);OPENSSL_cleanse(new_hash,sizeof(new_hash));cJSON_Delete(req);
    if(ok)ok=db_exec(app->db,"COMMIT");else(void)db_exec(app->db,"ROLLBACK");if(!ok){api_reply(c,500,"DATABASE_ERROR","Password update failed",NULL);return;}cJSON *data=cJSON_CreateObject();cJSON_AddBoolToObject(data,"updated",true);api_reply(c,200,NULL,"Password updated",data);return;
  }
  if(mg_strcmp(hm->uri,mg_str("/api/v1/users/preferences"))==0&&mg_strcmp(hm->method,mg_str("GET"))==0){cJSON *data=cJSON_CreateObject();cJSON *p=load_preferences(app->db,identity->user_id);if(!p){cJSON_Delete(data);api_reply(c,404,"PREFERENCES_NOT_FOUND","Preferences not found",NULL);return;}cJSON_AddItemToObject(data,"preferences",p);api_reply(c,200,NULL,"Preferences retrieved",data);return;}
  if(mg_strcmp(hm->uri,mg_str("/api/v1/users/preferences"))==0&&mg_strcmp(hm->method,mg_str("PUT"))==0){
    cJSON *req=json_parse_body(hm);if(!has_only_preference_fields(req)){cJSON_Delete(req);api_reply(c,400,"VALIDATION_ERROR","Preference values must be boolean known fields",NULL);return;}
    cJSON *current=load_preferences(app->db,identity->user_id);if(!current){cJSON_Delete(req);api_reply(c,500,"DATABASE_ERROR","Preferences unavailable",NULL);return;}
    for(cJSON *item=req->child;item;item=item->next){cJSON *old=cJSON_GetObjectItemCaseSensitive(current,item->string);if(old)cJSON_ReplaceItemInObjectCaseSensitive(current,item->string,cJSON_Duplicate(item,true));}
    sqlite3_stmt *st=NULL;bool ok=sqlite3_prepare_v2(app->db,"UPDATE user_preferences SET practice_reminders=?,weekly_summary=?,low_credit_alerts=?,reduced_motion=?,compact_density=?,updated_at=CURRENT_TIMESTAMP WHERE user_id=?",-1,&st,NULL)==SQLITE_OK;
    const char *keys[]={"practiceReminders","weeklySummary","lowCreditAlerts","reducedMotion","compactDensity"};
    if(ok){for(int i=0;i<5;i++)sqlite3_bind_int(st,i+1,cJSON_IsTrue(cJSON_GetObjectItemCaseSensitive(current,keys[i]))?1:0);sqlite3_bind_text(st,6,identity->user_id,-1,SQLITE_TRANSIENT);ok=sqlite3_step(st)==SQLITE_DONE;}
    sqlite3_finalize(st);cJSON_Delete(current);cJSON_Delete(req);if(!ok){api_reply(c,500,"DATABASE_ERROR","Preferences could not be saved",NULL);return;}
    cJSON *data=cJSON_CreateObject();cJSON_AddItemToObject(data,"preferences",load_preferences(app->db,identity->user_id));api_reply(c,200,NULL,"Preferences saved",data);return;
  }
  api_reply(c,404,"NOT_FOUND","User endpoint not found",NULL);
}
