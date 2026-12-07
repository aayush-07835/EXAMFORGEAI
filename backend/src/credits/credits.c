#include "examforge.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static bool ledger_change(sqlite3 *db, const char *user_id, int amount,
                          const char *kind, const char *reason,
                          const char *reference_id, const char *idempotency_key) {
  if (amount <= 0 || user_id == NULL || kind == NULL) return false;
  if (!db_exec(db, "BEGIN IMMEDIATE")) return false;
  sqlite3_stmt *st = NULL;
  if (idempotency_key != NULL) {
    bool prepared = sqlite3_prepare_v2(db, "SELECT kind,amount,reason,reference_id FROM credit_transactions WHERE user_id=? AND idempotency_key=?", -1, &st, NULL) == SQLITE_OK;
    if (!prepared) { (void) db_exec(db, "ROLLBACK"); return false; }
    sqlite3_bind_text(st, 1, user_id, -1, SQLITE_TRANSIENT);
    sqlite3_bind_text(st, 2, idempotency_key, -1, SQLITE_TRANSIENT);
    int step = sqlite3_step(st);
    if (step == SQLITE_ROW) {
      const char *existing_kind = (const char *) sqlite3_column_text(st, 0);
      const char *existing_reason = (const char *) sqlite3_column_text(st, 2);
      const char *existing_reference = (const char *) sqlite3_column_text(st, 3);
      bool same = existing_kind && existing_reason && strcmp(existing_kind, kind) == 0 &&
        sqlite3_column_int(st, 1) == amount && strcmp(existing_reason, reason ? reason : "adjustment") == 0 &&
        ((existing_reference == NULL && reference_id == NULL) ||
         (existing_reference != NULL && reference_id != NULL && strcmp(existing_reference, reference_id) == 0));
      sqlite3_finalize(st);
      if (same) { bool committed = db_exec(db, "COMMIT"); if (!committed) (void) db_exec(db, "ROLLBACK"); return committed; }
      (void) db_exec(db, "ROLLBACK");
      return false;
    }
    sqlite3_finalize(st); st = NULL;
    if (step != SQLITE_DONE) { (void) db_exec(db, "ROLLBACK"); return false; }
  }
  const char *sql = strcmp(kind, "debit") == 0
    ? "UPDATE credits SET balance=balance-? WHERE user_id=? AND balance>=?"
    : "UPDATE credits SET balance=balance+? WHERE user_id=?";
  bool ok = sqlite3_prepare_v2(db, sql, -1, &st, NULL) == SQLITE_OK;
  if (ok) {
    sqlite3_bind_int(st, 1, amount); sqlite3_bind_text(st, 2, user_id, -1, SQLITE_TRANSIENT);
    if (strcmp(kind, "debit") == 0) sqlite3_bind_int(st, 3, amount);
    ok = sqlite3_step(st) == SQLITE_DONE && sqlite3_changes(db) == 1;
  }
  sqlite3_finalize(st); st = NULL;
  int balance = -1;
  if (ok && sqlite3_prepare_v2(db, "SELECT balance FROM credits WHERE user_id=?", -1, &st, NULL) == SQLITE_OK) {
    sqlite3_bind_text(st, 1, user_id, -1, SQLITE_TRANSIENT);
    if (sqlite3_step(st) == SQLITE_ROW) balance = sqlite3_column_int(st, 0); else ok = false;
  } else ok = false;
  sqlite3_finalize(st); st = NULL;
  char tx_id[64];
  if (ok && !secure_random_id(tx_id, sizeof(tx_id), "ct_")) ok = false;
  if (ok && sqlite3_prepare_v2(db,
      "INSERT INTO credit_transactions(id,user_id,kind,amount,balance_after,reason,reference_id,idempotency_key) VALUES(?,?,?,?,?,?,?,?)",
      -1, &st, NULL) == SQLITE_OK) {
    sqlite3_bind_text(st, 1, tx_id, -1, SQLITE_TRANSIENT);
    sqlite3_bind_text(st, 2, user_id, -1, SQLITE_TRANSIENT);
    sqlite3_bind_text(st, 3, kind, -1, SQLITE_TRANSIENT);
    sqlite3_bind_int(st, 4, amount); sqlite3_bind_int(st, 5, balance);
    sqlite3_bind_text(st, 6, reason ? reason : "adjustment", -1, SQLITE_TRANSIENT);
    if (reference_id) sqlite3_bind_text(st, 7, reference_id, -1, SQLITE_TRANSIENT); else sqlite3_bind_null(st, 7);
    if (idempotency_key) sqlite3_bind_text(st, 8, idempotency_key, -1, SQLITE_TRANSIENT); else sqlite3_bind_null(st, 8);
    ok = sqlite3_step(st) == SQLITE_DONE;
  } else if (ok) ok = false;
  sqlite3_finalize(st);
  if (ok) { bool committed = db_exec(db, "COMMIT"); if (!committed) (void) db_exec(db, "ROLLBACK"); return committed; }
  (void) db_exec(db, "ROLLBACK");
  return false;
}

bool credits_debit(sqlite3 *db, const char *user_id, int amount,
                   const char *reason, const char *reference_id,
                   const char *idempotency_key) {
  return ledger_change(db, user_id, amount, "debit", reason, reference_id, idempotency_key);
}

bool credits_refund(sqlite3 *db, const char *user_id, int amount,
                    const char *reason, const char *reference_id,
                    const char *idempotency_key) {
  return ledger_change(db, user_id, amount, "refund", reason, reference_id, idempotency_key);
}

void handle_credits(app_context *app, struct mg_connection *c,
                    struct mg_http_message *hm, const auth_identity *identity) {
  if (mg_strcmp(hm->uri,mg_str("/api/v1/credits/balance")) == 0 && mg_strcmp(hm->method,mg_str("GET")) == 0) {
    sqlite3_stmt *st = NULL; int balance = 0; int used = 0;
    if (sqlite3_prepare_v2(app->db, "SELECT balance FROM credits WHERE user_id=?", -1, &st, NULL) == SQLITE_OK) {
      sqlite3_bind_text(st, 1, identity->user_id, -1, SQLITE_TRANSIENT);
      if (sqlite3_step(st) == SQLITE_ROW) balance = sqlite3_column_int(st, 0);
    }
    sqlite3_finalize(st); st = NULL;
    if (sqlite3_prepare_v2(app->db, "SELECT COALESCE(SUM(amount),0) FROM credit_transactions WHERE user_id=? AND kind='debit' AND created_at >= strftime('%Y-%m-01','now')", -1, &st, NULL) == SQLITE_OK) {
      sqlite3_bind_text(st, 1, identity->user_id, -1, SQLITE_TRANSIENT);
      if (sqlite3_step(st) == SQLITE_ROW) used = sqlite3_column_int(st, 0);
    }
    sqlite3_finalize(st);
    cJSON *data = cJSON_CreateObject();
    cJSON_AddNumberToObject(data, "availableCredits", balance);
    cJSON_AddNumberToObject(data, "monthlyAllocation", 0);
    cJSON_AddNumberToObject(data, "usedThisMonth", used);
    api_reply(c, 200, NULL, "Credit balance retrieved", data); return;
  }
  if (mg_strcmp(hm->uri,mg_str("/api/v1/credits/transactions")) == 0 && mg_strcmp(hm->method,mg_str("GET")) == 0) {
    sqlite3_stmt *st = NULL;
    cJSON *data = cJSON_CreateObject(), *items = cJSON_CreateArray();
    int limit = 50;
    char limit_buf[24];
    if (mg_http_get_var(&hm->query, "limit", limit_buf, sizeof(limit_buf)) > 0) {
      int n = atoi(limit_buf); if (n > 0 && n <= 100) limit = n;
    }
    const char *sql = "SELECT id,kind,amount,balance_after,reason,reference_id,created_at FROM credit_transactions WHERE user_id=? ORDER BY created_at DESC,rowid DESC LIMIT ?";
    if (sqlite3_prepare_v2(app->db, sql, -1, &st, NULL) == SQLITE_OK) {
      sqlite3_bind_text(st, 1, identity->user_id, -1, SQLITE_TRANSIENT); sqlite3_bind_int(st, 2, limit);
      while (sqlite3_step(st) == SQLITE_ROW) {
        cJSON *item = cJSON_CreateObject();
        cJSON_AddStringToObject(item, "id", (const char *) sqlite3_column_text(st,0));
        cJSON_AddStringToObject(item, "kind", (const char *) sqlite3_column_text(st,1));
        cJSON_AddNumberToObject(item, "amount", sqlite3_column_int(st,2));
        cJSON_AddNumberToObject(item, "balanceAfter", sqlite3_column_int(st,3));
        cJSON_AddStringToObject(item, "reason", (const char *) sqlite3_column_text(st,4));
        const unsigned char *ref = sqlite3_column_text(st,5); if (ref) cJSON_AddStringToObject(item,"referenceId",(const char *)ref);
        cJSON_AddStringToObject(item, "createdAt", (const char *) sqlite3_column_text(st,6)); cJSON_AddItemToArray(items,item);
      }
    }
    sqlite3_finalize(st); cJSON_AddItemToObject(data,"transactions",items); cJSON_AddNullToObject(data,"nextCursor");
    api_reply(c,200,NULL,"Credit history retrieved",data); return;
  }
  api_reply(c,404,"NOT_FOUND","Credit endpoint not found",NULL);
}
