#include "examforge.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

static void utc_timestamp(char out[32]) {
  time_t now = time(NULL);
  struct tm tm_utc;
#ifdef _WIN32
  gmtime_s(&tm_utc, &now);
#else
  gmtime_r(&now, &tm_utc);
#endif
  (void) strftime(out, 32, "%Y-%m-%dT%H:%M:%SZ", &tm_utc);
}

cJSON *api_ok(cJSON *data, const char *message) {
  cJSON *body = cJSON_CreateObject();
  cJSON_AddBoolToObject(body, "success", true);
  cJSON_AddItemToObject(body, "data", data ? data : cJSON_CreateObject());
  if (message != NULL) cJSON_AddStringToObject(body, "message", message);
  char timestamp[32]; utc_timestamp(timestamp);
  cJSON_AddStringToObject(body, "timestamp", timestamp);
  return body;
}

void api_reply_json(struct mg_connection *c, int status, cJSON *body) {
  char *encoded = cJSON_PrintUnformatted(body);
  if (encoded == NULL) encoded = strdup("{\"success\":false,\"code\":\"INTERNAL_ERROR\",\"message\":\"Response serialization failed\",\"status\":500}");
  const char *origin = getenv("CORS_ORIGIN");
  if (origin == NULL || origin[0] == '\0') origin = "http://localhost:3000";
  char headers[768];
  (void) snprintf(headers, sizeof(headers),
    "Content-Type: application/json; charset=utf-8\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nAccess-Control-Allow-Origin: %s\r\nVary: Origin\r\nAccess-Control-Allow-Headers: Authorization, Content-Type, Idempotency-Key\r\nAccess-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS\r\n",
    origin);
  mg_http_reply(c, status,
    headers,
    "%s", encoded ? encoded : "{}");
  free(encoded);
  cJSON_Delete(body);
}

void api_reply(struct mg_connection *c, int status, const char *code,
               const char *message, cJSON *data) {
  if (status >= 400) {
    cJSON *body = cJSON_CreateObject();
    char timestamp[32]; utc_timestamp(timestamp);
    cJSON_AddBoolToObject(body, "success", false);
    cJSON_AddStringToObject(body, "code", code ? code : "INTERNAL_ERROR");
    cJSON_AddStringToObject(body, "message", message ? message : "Request failed");
    cJSON_AddNumberToObject(body, "status", status);
    cJSON_AddStringToObject(body, "timestamp", timestamp);
    api_reply_json(c, status, body);
    cJSON_Delete(data);
  } else {
    api_reply_json(c, status, api_ok(data, message));
  }
}

cJSON *json_parse_body(struct mg_http_message *hm) {
  return cJSON_ParseWithLength(hm->body.buf, hm->body.len);
}

const char *json_string(cJSON *obj, const char *key) {
  cJSON *v = cJSON_GetObjectItemCaseSensitive(obj, key);
  return cJSON_IsString(v) ? v->valuestring : NULL;
}

bool json_boolean(cJSON *obj, const char *key, bool fallback) {
  cJSON *v = cJSON_GetObjectItemCaseSensitive(obj, key);
  return cJSON_IsBool(v) ? cJSON_IsTrue(v) : fallback;
}

int json_integer(cJSON *obj, const char *key, int fallback) {
  cJSON *v = cJSON_GetObjectItemCaseSensitive(obj, key);
  return cJSON_IsNumber(v) ? v->valueint : fallback;
}
