#include "examforge.h"
#include "schema_sql.h"
#include <stdio.h>
#include <string.h>

bool db_exec(sqlite3 *db, const char *sql) {
  char *error = NULL;
  int rc = sqlite3_exec(db, sql, NULL, NULL, &error);
  if (error != NULL) sqlite3_free(error);
  return rc == SQLITE_OK;
}

bool database_migrate(sqlite3 *db, char *error, size_t error_cap) {
  int rc = sqlite3_exec(db, "BEGIN IMMEDIATE; CREATE TABLE IF NOT EXISTS schema_migrations(version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);", NULL, NULL, NULL);
  int current = 0; sqlite3_stmt *st = NULL;
  if (rc == SQLITE_OK && sqlite3_prepare_v2(db, "SELECT COALESCE(MAX(version),0) FROM schema_migrations", -1, &st, NULL) == SQLITE_OK && sqlite3_step(st) == SQLITE_ROW) current = sqlite3_column_int(st, 0);
  else if (rc == SQLITE_OK) rc = SQLITE_ERROR;
  sqlite3_finalize(st);
  const char *const *migrations[] = {EXAMFORGE_MIGRATION_1, EXAMFORGE_MIGRATION_2};
  const size_t counts[] = {sizeof(EXAMFORGE_MIGRATION_1) / sizeof(EXAMFORGE_MIGRATION_1[0]), sizeof(EXAMFORGE_MIGRATION_2) / sizeof(EXAMFORGE_MIGRATION_2[0])};
  for (int version = current + 1; rc == SQLITE_OK && version <= 2; version++) {
    for (size_t i = 0; rc == SQLITE_OK && i < counts[version - 1]; i++) rc = sqlite3_exec(db, migrations[version - 1][i], NULL, NULL, NULL);
    if (rc == SQLITE_OK) {
      if (sqlite3_prepare_v2(db, "INSERT INTO schema_migrations(version) VALUES(?)", -1, &st, NULL) != SQLITE_OK) rc = SQLITE_ERROR;
      else { sqlite3_bind_int(st, 1, version); if (sqlite3_step(st) != SQLITE_DONE) rc = sqlite3_errcode(db); }
      sqlite3_finalize(st); st = NULL;
    }
  }
  if (rc == SQLITE_OK) rc = sqlite3_exec(db, "COMMIT;", NULL, NULL, NULL);
  else (void) sqlite3_exec(db, "ROLLBACK;", NULL, NULL, NULL);
  if (rc != SQLITE_OK) snprintf(error, error_cap, "Database migration failed (%d): %.150s", rc, sqlite3_errmsg(db));
  return rc == SQLITE_OK;
}

bool database_open(app_context *app, char *error, size_t error_cap) {
  int rc = sqlite3_open_v2(app->config.database_path, &app->db,
                           SQLITE_OPEN_READWRITE | SQLITE_OPEN_CREATE | SQLITE_OPEN_FULLMUTEX,
                           NULL);
  if (rc != SQLITE_OK) {
    snprintf(error, error_cap, "Cannot open SQLite database: %.150s", app->db ? sqlite3_errmsg(app->db) : "allocation failure");
    return false;
  }
  sqlite3_busy_timeout(app->db, 5000);
  if (!db_exec(app->db, "PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=5000;")) {
    snprintf(error, error_cap, "Cannot configure SQLite database: %.150s", sqlite3_errmsg(app->db));
    database_close(app);
    return false;
  }
  return database_migrate(app->db, error, error_cap);
}

void database_close(app_context *app) {
  if (app->db != NULL) {
    sqlite3_close(app->db);
    app->db = NULL;
  }
}
