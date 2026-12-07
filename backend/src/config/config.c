#include "examforge.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static const char *env_or(const char *name, const char *fallback) {
  const char *value = getenv(name);
  return value == NULL || value[0] == '\0' ? fallback : value;
}

static bool copy_env(char *dst, size_t cap, const char *name,
                     const char *fallback, char *error, size_t error_cap) {
  const char *value = env_or(name, fallback);
  size_t n = strlen(value);
  if (n >= cap) {
    snprintf(error, error_cap, "%s exceeds its configured length", name);
    return false;
  }
  memcpy(dst, value, n + 1);
  return true;
}

static bool parse_uint(const char *name, const char *fallback, unsigned *value,
                       unsigned min, unsigned max, char *error, size_t error_cap) {
  const char *src = env_or(name, fallback);
  char *end = NULL;
  unsigned long parsed = strtoul(src, &end, 10);
  if (end == src || *end != '\0' || parsed < min || parsed > max) {
    snprintf(error, error_cap, "%s must be an integer between %u and %u", name, min, max);
    return false;
  }
  *value = (unsigned) parsed;
  return true;
}

static bool is_loopback_mock_url(const char *base) {
  const char *port = NULL;
  if (strncmp(base, "http://127.0.0.1:", 17) == 0) port = base + 17;
  else if (strncmp(base, "http://localhost:", 17) == 0) port = base + 17;
  if (port == NULL) return false;
  const char *slash = strchr(port, '/');
  if (slash == NULL || strcmp(slash, "/v1beta") != 0 || slash == port) return false;
  for (const char *p = port; p < slash; p++) if (*p < '0' || *p > '9') return false;
  char port_text[8];
  size_t n = (size_t)(slash - port);
  if (n >= sizeof(port_text)) return false;
  memcpy(port_text, port, n);
  port_text[n] = '\0';
  char *end = NULL;
  unsigned long value = strtoul(port_text, &end, 10);
  return end != port_text && *end == '\0' && value >= 1 && value <= 65535;
}

bool config_load(app_config *cfg, char *error, size_t error_cap) {
  memset(cfg, 0, sizeof(*cfg));
  const char *dev = env_or("APP_ENV", "development");
  cfg->development_mode = strcmp(dev, "production") != 0;
  if (!copy_env(cfg->bind_host, sizeof(cfg->bind_host), "HOST", "127.0.0.1", error, error_cap) ||
      !copy_env(cfg->database_path, sizeof(cfg->database_path), "DATABASE_PATH", "database/examforge-dev.sqlite3", error, error_cap) ||
      !copy_env(cfg->upload_dir, sizeof(cfg->upload_dir), "UPLOAD_DIR", "storage/uploads", error, error_cap) ||
      !copy_env(cfg->temporary_dir, sizeof(cfg->temporary_dir), "TEMPORARY_DIR", "storage/temporary", error, error_cap) ||
      !copy_env(cfg->cors_origin, sizeof(cfg->cors_origin), "CORS_ORIGIN", "http://localhost:3000", error, error_cap) ||
      !copy_env(cfg->gemini_api_key, sizeof(cfg->gemini_api_key), "GEMINI_API_KEY", "", error, error_cap) ||
      !copy_env(cfg->gemini_api_base_url, sizeof(cfg->gemini_api_base_url), "GEMINI_API_BASE_URL", "https://generativelanguage.googleapis.com/v1beta", error, error_cap) ||
      !copy_env(cfg->gemini_model, sizeof(cfg->gemini_model), "GEMINI_MODEL", "gemini-3.5-flash-lite", error, error_cap)) return false;

  const char *base = cfg->gemini_api_base_url;
  bool official = strcmp(base, "https://generativelanguage.googleapis.com/v1beta") == 0;
  bool https = official;
  bool loopback_http = cfg->development_mode && is_loopback_mock_url(base);
  if ((!cfg->development_mode && !official) || (cfg->development_mode && !https && !loopback_http)) {
    snprintf(error, error_cap, "GEMINI_API_BASE_URL must be the official HTTPS endpoint (only development may use a loopback mock)");
    return false;
  }
  for (const unsigned char *p = (const unsigned char *)cfg->gemini_model; *p; p++) {
    if (!( (*p >= 'a' && *p <= 'z') || (*p >= 'A' && *p <= 'Z') ||
           (*p >= '0' && *p <= '9') || *p == '.' || *p == '-' )) {
      snprintf(error, error_cap, "GEMINI_MODEL may contain only letters, digits, dots, and hyphens");
      return false;
    }
  }

  unsigned port = 8080;
  unsigned hours = 24;
  unsigned upload_mib = 100;
  unsigned timeout = 90;
  if (!parse_uint("PORT", "8080", &port, 1, 65535, error, error_cap) ||
      !parse_uint("SESSION_HOURS", "24", &hours, 1, 720, error, error_cap) ||
      !parse_uint("MAX_UPLOAD_MIB", "100", &upload_mib, 1, 100, error, error_cap) ||
      !parse_uint("REQUEST_TIMEOUT_SECONDS", "90", &timeout, 5, 600, error, error_cap)) return false;
  cfg->port = (unsigned short) port;
  cfg->session_hours = hours;
  cfg->max_upload_bytes = (size_t) upload_mib * 1024U * 1024U;
  cfg->request_timeout_seconds = timeout;
  return true;
}
