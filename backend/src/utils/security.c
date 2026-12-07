#include "examforge.h"
#include <argon2.h>
#include <openssl/crypto.h>
#include <openssl/evp.h>
#include <openssl/rand.h>
#include <stdio.h>
#include <string.h>
#include <time.h>

bool secure_random_bytes(unsigned char *out, size_t n) {
  return n <= INT_MAX && RAND_bytes(out, (int) n) == 1;
}

bool secure_random_id(char *out, size_t cap, const char *prefix) {
  unsigned char bytes[16];
  if (!secure_random_bytes(bytes, sizeof(bytes))) return false;
  size_t off = (size_t) snprintf(out, cap, "%s", prefix);
  if (off >= cap || cap - off < sizeof(bytes) * 2 + 1) return false;
  for (size_t i = 0; i < sizeof(bytes); i++) {
    (void) snprintf(out + off + i * 2, cap - off - i * 2, "%02x", bytes[i]);
  }
  return true;
}

bool secure_sha256_hex(const unsigned char *src, size_t n, char *out, size_t cap) {
  unsigned char digest[EVP_MAX_MD_SIZE]; unsigned int digest_len = 0;
  if (cap < 65 || EVP_Digest(src, n, digest, &digest_len, EVP_sha256(), NULL) != 1 || digest_len != 32) return false;
  for (unsigned i = 0; i < digest_len; i++) (void) snprintf(out + i * 2, cap - i * 2, "%02x", digest[i]);
  return true;
}

bool password_hash(const char *password, char *out, size_t cap) {
  unsigned char salt[16];
  if (password == NULL || strlen(password) < 8 || cap < 128 || !secure_random_bytes(salt, sizeof(salt))) return false;
  int rc = argon2id_hash_encoded(3, 65536, 1, password, strlen(password),
                                 salt, sizeof(salt), 32, out, cap);
  OPENSSL_cleanse(salt, sizeof(salt));
  return rc == ARGON2_OK;
}

bool password_verify(const char *password, const char *encoded) {
  return password != NULL && encoded != NULL &&
         argon2id_verify(encoded, password, strlen(password)) == ARGON2_OK;
}

bool constant_time_equal(const char *a, const char *b) {
  if (a == NULL || b == NULL) return false;
  size_t an = strlen(a), bn = strlen(b);
  return an == bn && CRYPTO_memcmp(a, b, an) == 0;
}

int64_t unix_time_now(void) { return (int64_t) time(NULL); }
