#include "examforge.h"
#include <ctype.h>
#include <openssl/crypto.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

static bool valid_email(const char *s) {
  if (!s || strlen(s) > 254) return false;
  const char *at = strchr(s, '@');
  return at && at != s && strchr(at + 1, '.') && strchr(at + 1, '.') < s + strlen(s) - 1 && strpbrk(s, " \r\n\t") == NULL;
}

static void iso_time(int64_t epoch,char out[32]){time_t t=(time_t)epoch;struct tm utc;
#ifdef _WIN32
  gmtime_s(&utc,&t);
#else
  gmtime_r(&t,&utc);
#endif
  (void)strftime(out,32,"%Y-%m-%dT%H:%M:%SZ",&utc);
}

static cJSON *user_json(sqlite3 *db, const char *id) {
  sqlite3_stmt *st = NULL;
  if (sqlite3_prepare_v2(db, "SELECT u.id,u.full_name,u.email,u.institution,u.target_exam,u.created_at,c.balance FROM users u JOIN credits c ON c.user_id=u.id WHERE u.id=?", -1, &st, NULL) != SQLITE_OK) return NULL;
  sqlite3_bind_text(st, 1, id, -1, SQLITE_TRANSIENT);
  cJSON *user = NULL;
  if (sqlite3_step(st) == SQLITE_ROW) {
    user = cJSON_CreateObject();
    cJSON_AddStringToObject(user,"id",(const char *)sqlite3_column_text(st,0));
    cJSON_AddStringToObject(user,"fullName",(const char *)sqlite3_column_text(st,1));
    cJSON_AddStringToObject(user,"email",(const char *)sqlite3_column_text(st,2));
    cJSON_AddStringToObject(user,"institution",(const char *)sqlite3_column_text(st,3));
    cJSON_AddStringToObject(user,"targetExam",(const char *)sqlite3_column_text(st,4));
    cJSON_AddStringToObject(user,"memberSince",(const char *)sqlite3_column_text(st,5));
    cJSON_AddStringToObject(user,"planName","Academic Standard");
    cJSON_AddNumberToObject(user,"credits",sqlite3_column_int(st,6));
  }
  sqlite3_finalize(st); return user;
}

static bool create_session(app_context *app, const char *user_id, cJSON **session) {
  char token[80], hash[65], session_id[64];
  unsigned char raw[32];
  if (!secure_random_bytes(raw,sizeof(raw))) return false;
  for (size_t i=0;i<sizeof(raw);i++) (void)snprintf(token+i*2,sizeof(token)-i*2,"%02x",raw[i]);
  if (!secure_sha256_hex((const unsigned char *)token,strlen(token),hash,sizeof(hash)) || !secure_random_id(session_id,sizeof(session_id),"ses_")) return false;
  int64_t now = unix_time_now(), expires = now + (int64_t)app->config.session_hours * 3600;
  sqlite3_stmt *st = NULL;
  const char *sql="INSERT INTO sessions(id,user_id,token_hash,created_at,expires_at) VALUES(?,?,?,?,?)";
  bool ok=sqlite3_prepare_v2(app->db,sql,-1,&st,NULL)==SQLITE_OK;
  if(ok){sqlite3_bind_text(st,1,session_id,-1,SQLITE_TRANSIENT);sqlite3_bind_text(st,2,user_id,-1,SQLITE_TRANSIENT);sqlite3_bind_text(st,3,hash,-1,SQLITE_TRANSIENT);sqlite3_bind_int64(st,4,now);sqlite3_bind_int64(st,5,expires);ok=sqlite3_step(st)==SQLITE_DONE;}
  sqlite3_finalize(st); if(!ok)return false;
  *session=cJSON_CreateObject(); cJSON_AddStringToObject(*session,"token",token); cJSON_AddNumberToObject(*session,"expires",(double)expires);
  OPENSSL_cleanse(raw,sizeof(raw)); OPENSSL_cleanse(hash,sizeof(hash));
  return true;
}

bool allow_auth_request(app_context *app,struct mg_connection *c,const char *scope,unsigned limit,int64_t window_seconds){
  char key[128];size_t off=(size_t)snprintf(key,sizeof(key),"%s:",scope);const struct mg_addr *remote=&c->rem;size_t bytes=remote->is_ip6?16U:4U;if(off+bytes*2>=sizeof(key))return false;for(size_t i=0;i<bytes;i++)(void)snprintf(key+off+i*2,sizeof(key)-off-i*2,"%02x",remote->addr.ip[i]);
  int64_t now=unix_time_now();sqlite3_stmt *st=NULL;bool ok=false;if(db_exec(app->db,"BEGIN IMMEDIATE")&&sqlite3_prepare_v2(app->db,"INSERT INTO rate_limits(limit_key,window_start,hit_count) VALUES(?,?,1) ON CONFLICT(limit_key) DO UPDATE SET hit_count=CASE WHEN excluded.window_start-rate_limits.window_start>=? THEN 1 ELSE rate_limits.hit_count+1 END,window_start=CASE WHEN excluded.window_start-rate_limits.window_start>=? THEN excluded.window_start ELSE rate_limits.window_start END",-1,&st,NULL)==SQLITE_OK){sqlite3_bind_text(st,1,key,-1,SQLITE_TRANSIENT);sqlite3_bind_int64(st,2,now);sqlite3_bind_int64(st,3,window_seconds);sqlite3_bind_int64(st,4,window_seconds);ok=sqlite3_step(st)==SQLITE_DONE;}sqlite3_finalize(st);st=NULL;int hits=(int)limit+1;if(ok&&sqlite3_prepare_v2(app->db,"SELECT hit_count FROM rate_limits WHERE limit_key=?",-1,&st,NULL)==SQLITE_OK){sqlite3_bind_text(st,1,key,-1,SQLITE_TRANSIENT);if(sqlite3_step(st)==SQLITE_ROW)hits=sqlite3_column_int(st,0);else ok=false;}else ok=false;sqlite3_finalize(st);if(ok)ok=db_exec(app->db,"COMMIT");else(void)db_exec(app->db,"ROLLBACK");return ok&&hits<=(int)limit;
}

bool auth_resolve(app_context *app, struct mg_http_message *hm, auth_identity *identity) {
  memset(identity,0,sizeof(*identity));
  struct mg_str *header=mg_http_get_header(hm,"Authorization");
  if(!header || header->len<8 || memcmp(header->buf,"Bearer ",7)!=0) return false;
  size_t token_len=header->len-7; if(token_len<40 || token_len>=128) return false;
  char token[128],hash[65]; memcpy(token,header->buf+7,token_len);token[token_len]='\0';
  if(!secure_sha256_hex((const unsigned char *)token,token_len,hash,sizeof(hash)))return false;
  sqlite3_stmt *st=NULL; bool ok=false;
  if(sqlite3_prepare_v2(app->db,"SELECT id,user_id FROM sessions WHERE token_hash=? AND revoked_at IS NULL AND expires_at>?",-1,&st,NULL)==SQLITE_OK){
    sqlite3_bind_text(st,1,hash,-1,SQLITE_TRANSIENT);sqlite3_bind_int64(st,2,unix_time_now());
    if(sqlite3_step(st)==SQLITE_ROW){snprintf(identity->session_id,sizeof(identity->session_id),"%s",sqlite3_column_text(st,0));snprintf(identity->user_id,sizeof(identity->user_id),"%s",sqlite3_column_text(st,1));identity->authenticated=true;ok=true;}
  }
  sqlite3_finalize(st);OPENSSL_cleanse(token,sizeof(token));OPENSSL_cleanse(hash,sizeof(hash));return ok;
}

static void handle_register(app_context *app,struct mg_connection *c,struct mg_http_message *hm){
  cJSON *req=json_parse_body(hm); const char *name=json_string(req,"fullName"),*email=json_string(req,"email"),*password=json_string(req,"password");
  if(!cJSON_IsObject(req)||!name||strlen(name)<2||strlen(name)>120||!valid_email(email)||!password||strlen(password)<8||strlen(password)>256){cJSON_Delete(req);api_reply(c,400,"VALIDATION_ERROR","Provide a name, valid email, and password of at least 8 characters",NULL);return;}
  char normalized[256];size_t n=strlen(email);for(size_t i=0;i<=n;i++)normalized[i]=(char)tolower((unsigned char)email[i]);
  char hash[256],user_id[64],grant_id[64];
  if(!password_hash(password,hash,sizeof(hash))||!secure_random_id(user_id,sizeof(user_id),"usr_")||!secure_random_id(grant_id,sizeof(grant_id),"ct_")){cJSON_Delete(req);api_reply(c,500,"INTERNAL_ERROR","Secure account initialization failed",NULL);return;}
  bool ok=db_exec(app->db,"BEGIN IMMEDIATE");sqlite3_stmt *st=NULL;
  if(ok&&sqlite3_prepare_v2(app->db,"INSERT INTO users(id,full_name,email,password_hash) VALUES(?,?,?,?)",-1,&st,NULL)==SQLITE_OK){sqlite3_bind_text(st,1,user_id,-1,SQLITE_TRANSIENT);sqlite3_bind_text(st,2,name,-1,SQLITE_TRANSIENT);sqlite3_bind_text(st,3,normalized,-1,SQLITE_TRANSIENT);sqlite3_bind_text(st,4,hash,-1,SQLITE_TRANSIENT);ok=sqlite3_step(st)==SQLITE_DONE;}else ok=false;sqlite3_finalize(st);st=NULL;
  if(ok&&sqlite3_prepare_v2(app->db,"INSERT INTO credits(user_id,balance) VALUES(?,500)",-1,&st,NULL)==SQLITE_OK){sqlite3_bind_text(st,1,user_id,-1,SQLITE_TRANSIENT);ok=sqlite3_step(st)==SQLITE_DONE;}else if(ok)ok=false;sqlite3_finalize(st);st=NULL;
  if(ok&&sqlite3_prepare_v2(app->db,"INSERT INTO credit_transactions(id,user_id,kind,amount,balance_after,reason) VALUES(?,?,'grant',500,500,'initial_grant')",-1,&st,NULL)==SQLITE_OK){sqlite3_bind_text(st,1,grant_id,-1,SQLITE_TRANSIENT);sqlite3_bind_text(st,2,user_id,-1,SQLITE_TRANSIENT);ok=sqlite3_step(st)==SQLITE_DONE;}else if(ok)ok=false;sqlite3_finalize(st);st=NULL;
  if(ok&&sqlite3_prepare_v2(app->db,"INSERT INTO user_preferences(user_id) VALUES(?)",-1,&st,NULL)==SQLITE_OK){sqlite3_bind_text(st,1,user_id,-1,SQLITE_TRANSIENT);ok=sqlite3_step(st)==SQLITE_DONE;}else if(ok)ok=false;sqlite3_finalize(st);
  cJSON *session=NULL;if(ok)ok=create_session(app,user_id,&session);
  if(!ok){int code=sqlite3_errcode(app->db);(void)db_exec(app->db,"ROLLBACK");cJSON_Delete(req);if(code==SQLITE_CONSTRAINT||code==SQLITE_CONSTRAINT_UNIQUE)api_reply(c,409,"EMAIL_EXISTS","An account already exists for this email address",NULL);else api_reply(c,500,"DATABASE_ERROR","Account could not be created",NULL);return;}
  ok=db_exec(app->db,"COMMIT");cJSON_Delete(req);if(!ok){(void)db_exec(app->db,"ROLLBACK");cJSON_Delete(session);api_reply(c,500,"DATABASE_ERROR","Account transaction could not be committed",NULL);return;}
  cJSON *data=cJSON_CreateObject();cJSON *user=user_json(app->db,user_id);cJSON_AddItemToObject(data,"user",user);cJSON_AddStringToObject(data,"token",json_string(session,"token"));char expires[32];iso_time(json_integer(session,"expires",0),expires);cJSON_AddStringToObject(data,"expiresAt",expires);cJSON_Delete(session);api_reply(c,201,NULL,"Account created with 500 initial credits",data);
}

static void handle_login(app_context *app,struct mg_connection *c,struct mg_http_message *hm){
  cJSON *req=json_parse_body(hm);const char *email=json_string(req,"email"),*password=json_string(req,"password");
  if(!valid_email(email)||!password||strlen(password)>256){cJSON_Delete(req);api_reply(c,400,"VALIDATION_ERROR","Provide a valid email and password",NULL);return;}
  sqlite3_stmt *st=NULL;char id[80]={0},encoded[256]={0};bool found=false;
  if(sqlite3_prepare_v2(app->db,"SELECT id,password_hash FROM users WHERE email=? COLLATE NOCASE",-1,&st,NULL)==SQLITE_OK){sqlite3_bind_text(st,1,email,-1,SQLITE_TRANSIENT);if(sqlite3_step(st)==SQLITE_ROW){snprintf(id,sizeof(id),"%s",sqlite3_column_text(st,0));snprintf(encoded,sizeof(encoded),"%s",sqlite3_column_text(st,1));found=true;}}
  sqlite3_finalize(st);
  bool password_ok=found&&password_verify(password,encoded);cJSON_Delete(req);
  if(!password_ok){OPENSSL_cleanse(encoded,sizeof(encoded));api_reply(c,401,"INVALID_CREDENTIALS","Email or password is incorrect",NULL);return;}
  OPENSSL_cleanse(encoded,sizeof(encoded));cJSON *session=NULL;if(!create_session(app,id,&session)){api_reply(c,500,"SESSION_ERROR","Sign-in could not be completed",NULL);return;}
  cJSON *data=cJSON_CreateObject();cJSON_AddItemToObject(data,"user",user_json(app->db,id));cJSON_AddStringToObject(data,"token",json_string(session,"token"));char expires[32];iso_time(json_integer(session,"expires",0),expires);cJSON_AddStringToObject(data,"expiresAt",expires);cJSON_Delete(session);api_reply(c,200,NULL,"Signed in",data);
}

void handle_auth(app_context *app,struct mg_connection *c,struct mg_http_message *hm){
  if(mg_strcmp(hm->uri,mg_str("/api/v1/auth/register"))==0&&mg_strcmp(hm->method,mg_str("POST"))==0){if(!allow_auth_request(app,c,"register",10,3600)){api_reply(c,429,"RATE_LIMITED","Too many account requests from this address",NULL);return;}handle_register(app,c,hm);return;}
  if(mg_strcmp(hm->uri,mg_str("/api/v1/auth/login"))==0&&mg_strcmp(hm->method,mg_str("POST"))==0){if(!allow_auth_request(app,c,"login",10,900)){api_reply(c,429,"RATE_LIMITED","Too many sign-in attempts; try again later",NULL);return;}handle_login(app,c,hm);return;}
  if(mg_strcmp(hm->uri,mg_str("/api/v1/auth/forgot-password"))==0&&mg_strcmp(hm->method,mg_str("POST"))==0){if(!allow_auth_request(app,c,"forgot",5,900)){api_reply(c,429,"RATE_LIMITED","Too many password recovery requests",NULL);return;}cJSON *req=json_parse_body(hm);const char *email=json_string(req,"email");bool valid=valid_email(email);cJSON_Delete(req);if(!valid){api_reply(c,400,"VALIDATION_ERROR","Provide a valid email address",NULL);return;}cJSON *data=cJSON_CreateObject();cJSON_AddBoolToObject(data,"sent",false);cJSON_AddStringToObject(data,"delivery","not_configured");api_reply(c,200,NULL,"Password recovery email is not configured on this server",data);return;}
  if(mg_strcmp(hm->uri,mg_str("/api/v1/auth/logout"))==0&&mg_strcmp(hm->method,mg_str("POST"))==0){auth_identity who;if(!auth_resolve(app,hm,&who)){api_reply(c,401,"UNAUTHENTICATED","A valid session is required",NULL);return;}sqlite3_stmt *st=NULL;if(sqlite3_prepare_v2(app->db,"UPDATE sessions SET revoked_at=? WHERE id=?",-1,&st,NULL)==SQLITE_OK){sqlite3_bind_int64(st,1,unix_time_now());sqlite3_bind_text(st,2,who.session_id,-1,SQLITE_TRANSIENT);(void)sqlite3_step(st);}sqlite3_finalize(st);cJSON *data=cJSON_CreateObject();cJSON_AddBoolToObject(data,"loggedOut",true);api_reply(c,200,NULL,"Signed out",data);return;}
  api_reply(c,404,"NOT_FOUND","Authentication endpoint not found",NULL);
}
