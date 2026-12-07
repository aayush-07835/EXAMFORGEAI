#include "examforge.h"
#include <ctype.h>
#include <errno.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static bool uri_is(struct mg_http_message *hm,const char *path){return mg_strcmp(hm->uri,mg_str(path))==0;}

static void cors_preflight(app_context *app,struct mg_connection *c,struct mg_http_message *hm){
  struct mg_str *origin=mg_http_get_header(hm,"Origin");
  const char *allow=app->config.cors_origin;
  if(origin&&origin->len==strlen(allow)&&memcmp(origin->buf,allow,origin->len)==0){
    char headers[768];(void)snprintf(headers,sizeof(headers),"Access-Control-Allow-Origin: %s\r\nVary: Origin\r\nAccess-Control-Allow-Headers: Authorization, Content-Type, Idempotency-Key\r\nAccess-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS\r\nAccess-Control-Max-Age: 600\r\n",allow);
    mg_http_reply(c,204,headers,"",allow);
  }else api_reply(c,403,"CORS_ORIGIN_DENIED","Origin is not allowed",NULL);
}

void server_dispatch(app_context *app,struct mg_connection *c,int ev,void *ev_data){
  if(ev==MG_EV_HTTP_HDRS){
    struct mg_http_message *hm=(struct mg_http_message *)ev_data;
    if(uri_is(hm,"/api/v1/questions/generate")&&mg_strcmp(hm->method,mg_str("POST"))==0){
      handle_generation_stream(app,c,hm,NULL);return;
    }
    struct mg_str *len=mg_http_get_header(hm,"Content-Length");
    if(len){char b[32];if(len->len>=sizeof(b)){mg_http_reply(c,413,"Connection: close\r\n","Request too large");c->is_closing=1;return;}memcpy(b,len->buf,len->len);b[len->len]='\0';char *end=NULL;unsigned long long n=strtoull(b,&end,10);if(end==b||*end!='\0'||n>1024U*1024U+2048U){mg_http_reply(c,413,"Connection: close\r\n","Request too large");c->is_closing=1;}}
    return;
  }
  if(ev!=MG_EV_HTTP_MSG)return;
  struct mg_http_message *hm=(struct mg_http_message *)ev_data;
  if(mg_strcmp(hm->method,mg_str("OPTIONS"))==0){cors_preflight(app,c,hm);return;}
  if(uri_is(hm,"/health")&&mg_strcmp(hm->method,mg_str("GET"))==0){cJSON *data=cJSON_CreateObject();cJSON_AddStringToObject(data,"status","ready");api_reply(c,200,NULL,"Backend is ready",data);return;}
  if(uri_is(hm,"/api/v1/auth/register")||uri_is(hm,"/api/v1/auth/login")||uri_is(hm,"/api/v1/auth/forgot-password")||uri_is(hm,"/api/v1/auth/logout")){handle_auth(app,c,hm);return;}
  auth_identity identity;
  if(!auth_resolve(app,hm,&identity)){api_reply(c,401,"UNAUTHENTICATED","A valid session is required",NULL);return;}
  if(uri_is(hm,"/api/v1/users/me")||uri_is(hm,"/api/v1/users/profile")||uri_is(hm,"/api/v1/users/password")||uri_is(hm,"/api/v1/users/preferences")){handle_users(app,c,hm,&identity);return;}
  if(mg_match(hm->uri,mg_str("/api/v1/credits/*"),NULL)){handle_credits(app,c,hm,&identity);return;}
  if(uri_is(hm,"/api/v1/questions/generate")){handle_generation(app,c,hm,&identity);return;}
  if(mg_match(hm->uri,mg_str("/api/v1/library/#"),NULL)||mg_match(hm->uri,mg_str("/api/v1/questions/#"),NULL)){handle_library(app,c,hm,&identity);return;}
  if(mg_match(hm->uri,mg_str("/api/v1/practice/#"),NULL)){handle_practice(app,c,hm,&identity);return;}
  if(mg_match(hm->uri,mg_str("/api/v1/dashboard/*"),NULL)){handle_dashboard(app,c,hm,&identity);return;}
  api_reply(c,404,"NOT_FOUND","API endpoint not found",NULL);
}

static void network_handler(struct mg_connection *c,int ev,void *ev_data){
  app_context *app=(app_context *)c->fn_data;
  if(app)server_dispatch(app,c,ev,ev_data);
}

int server_run(app_context *app){
  struct mg_mgr mgr;mg_mgr_init(&mgr);
  char url[128];(void)snprintf(url,sizeof(url),"http://%s:%u",app->config.bind_host,(unsigned)app->config.port);
  struct mg_connection *listener=mg_http_listen(&mgr,url,network_handler,app);
  if(listener==NULL){fprintf(stderr,"Failed to listen at %s\n",url);mg_mgr_free(&mgr);return 1;}
  fprintf(stdout,"ExamForge C backend listening at %s (Mongoose %s)\n",url,MG_VERSION);
  while(!app->shutdown_requested)mg_mgr_poll(&mgr,100);
  mg_mgr_free(&mgr);return 0;
}
