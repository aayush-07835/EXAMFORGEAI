#ifndef EXAMFORGE_H
#define EXAMFORGE_H

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
#include "cJSON.h"
#include <sqlite3.h>
#include "mongoose.h"

typedef struct {
  char bind_host[64];
  unsigned short port;
  char database_path[512];
  char upload_dir[512];
  char temporary_dir[512];
  char cors_origin[256];
  char gemini_api_key[512];
  char gemini_api_base_url[512];
  char gemini_model[128];
  unsigned session_hours;
  size_t max_upload_bytes;
  unsigned request_timeout_seconds;
  bool development_mode;
} app_config;

typedef struct {
  sqlite3 *db;
  app_config config;
  volatile bool shutdown_requested;
} app_context;

typedef struct {
  char user_id[80];
  char session_id[80];
  bool authenticated;
} auth_identity;

bool config_load(app_config *cfg, char *error, size_t error_cap);
int generation_live_probe(const app_config *config);
bool database_open(app_context *app, char *error, size_t error_cap);
void database_close(app_context *app);
bool database_migrate(sqlite3 *db, char *error, size_t error_cap);
bool db_exec(sqlite3 *db, const char *sql);

void api_reply(struct mg_connection *c, int status, const char *code,
               const char *message, cJSON *data);
void api_reply_json(struct mg_connection *c, int status, cJSON *body);
cJSON *api_ok(cJSON *data, const char *message);
cJSON *json_parse_body(struct mg_http_message *hm);
const char *json_string(cJSON *obj, const char *key);
bool json_boolean(cJSON *obj, const char *key, bool fallback);
int json_integer(cJSON *obj, const char *key, int fallback);

bool secure_random_bytes(unsigned char *out, size_t n);
bool secure_random_id(char *out, size_t cap, const char *prefix);
bool secure_sha256_hex(const unsigned char *src, size_t n, char *out, size_t cap);
bool password_hash(const char *password, char *out, size_t cap);
bool password_verify(const char *password, const char *encoded);
bool constant_time_equal(const char *a, const char *b);
int64_t unix_time_now(void);

void handle_auth(app_context *app, struct mg_connection *c,
                 struct mg_http_message *hm);
void handle_users(app_context *app, struct mg_connection *c,
                  struct mg_http_message *hm, const auth_identity *identity);
void handle_credits(app_context *app, struct mg_connection *c,
                    struct mg_http_message *hm, const auth_identity *identity);
void handle_library(app_context *app, struct mg_connection *c,
                    struct mg_http_message *hm, const auth_identity *identity);
void handle_practice(app_context *app, struct mg_connection *c,
                     struct mg_http_message *hm, const auth_identity *identity);
void handle_dashboard(app_context *app, struct mg_connection *c,
                      struct mg_http_message *hm, const auth_identity *identity);
void handle_generation(app_context *app, struct mg_connection *c,
                       struct mg_http_message *hm, const auth_identity *identity);
void handle_generation_stream(app_context *app, struct mg_connection *c,
                              struct mg_http_message *hm,
                              const auth_identity *identity);
bool document_extract(const char *path, const char *extension,
                      char **text, size_t *text_len, char *error,
                      size_t error_cap);
bool document_validate_magic(const char *path, const char *extension,
                             size_t *file_size);
void document_sanitize_name(const char *input, char *output, size_t cap);
bool auth_resolve(app_context *app, struct mg_http_message *hm,
                  auth_identity *identity);
bool allow_auth_request(app_context *app, struct mg_connection *c,
                        const char *scope, unsigned limit,
                        int64_t window_seconds);
bool credits_debit(sqlite3 *db, const char *user_id, int amount,
                   const char *reason, const char *reference_id,
                   const char *idempotency_key);
bool credits_refund(sqlite3 *db, const char *user_id, int amount,
                    const char *reason, const char *reference_id,
                    const char *idempotency_key);
void server_dispatch(app_context *app, struct mg_connection *c, int ev,
                     void *ev_data);
int server_run(app_context *app);

#endif
