#include "examforge.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <errno.h>
#ifdef _WIN32
#include <direct.h>
#include <windows.h>
static bool ensure_directory(const char *path){return _mkdir(path)==0||errno==EEXIST;}
#else
#include <signal.h>
#include <sys/stat.h>
static bool ensure_directory(const char *path){return mkdir(path,0700)==0||errno==EEXIST;}
#endif

static app_context *global_app=NULL;
#ifndef _WIN32
static void request_shutdown(int sig){(void)sig;if(global_app)global_app->shutdown_requested=true;}
#endif
#ifdef _WIN32
static BOOL WINAPI console_handler(DWORD event){if(event==CTRL_C_EVENT||event==CTRL_BREAK_EVENT||event==CTRL_CLOSE_EVENT){if(global_app)global_app->shutdown_requested=true;return TRUE;}return FALSE;}
#endif

static bool ensure_parent_directories(const char *path){
  char tmp[512];size_t n=strlen(path);if(n>=sizeof(tmp))return false;memcpy(tmp,path,n+1);
  for(size_t i=1;i<n;i++)if(tmp[i]=='/'||tmp[i]=='\\'){char saved=tmp[i];tmp[i]='\0';if(tmp[0]&& !ensure_directory(tmp)){tmp[i]=saved;return false;}tmp[i]=saved;}
  return true;
}

int main(int argc,char **argv){
  app_context app;memset(&app,0,sizeof(app));char error[512]={0};
  if(!config_load(&app.config,error,sizeof(error))){fprintf(stderr,"Configuration error: %s\n",error);return 2;}
  if(argc==2&&strcmp(argv[1],"--gemini-probe")==0)return generation_live_probe(&app.config);
  if(argc!=1){fprintf(stderr,"Usage: examforge-backend [--gemini-probe]\n");return 2;}
  if(!ensure_parent_directories(app.config.database_path)||!ensure_parent_directories(app.config.upload_dir)||!ensure_directory(app.config.upload_dir)||!ensure_parent_directories(app.config.temporary_dir)||!ensure_directory(app.config.temporary_dir)){fprintf(stderr,"Unable to create required database/storage directory\n");return 2;}
  if(!database_open(&app,error,sizeof(error))){fprintf(stderr,"Database startup error: %s\n",error);return 2;}
  global_app=&app;
#ifdef _WIN32
  SetConsoleCtrlHandler(console_handler,TRUE);
#else
  signal(SIGINT,request_shutdown);signal(SIGTERM,request_shutdown);
#endif
  int rc=server_run(&app);database_close(&app);global_app=NULL;return rc;
}
