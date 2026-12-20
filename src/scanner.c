// Inside ( ): $$ and $tag$ strings (the closing tag must match the opening one) and
// /* */ comments, which nest (three levels, as mizzle reads them). Both may span lines;
// one left open runs to the end of the file, as mizzle reads it.

#include "tree_sitter/parser.h"

#include <stdbool.h>
#include <stdint.h>

enum { SQL_DOLLAR_STRING, SQL_BLOCK_COMMENT, ERROR_SENTINEL };

// ponytail: any non-ASCII character counts as a letter; mizzle takes Unicode letters only.
static bool tag_start(int32_t c) {
  return c == '_' || (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || c > 0x7f;
}

static bool tag_char(int32_t c) { return tag_start(c) || (c >= '0' && c <= '9'); }

static bool space(int32_t c) {
  return c == ' ' || c == '\t' || c == '\n' || c == '\r' || c == '\f' || c == '\v';
}

static void next(TSLexer *lexer) { lexer->advance(lexer, false); }

static bool dollar_string(TSLexer *lexer) {
  int32_t tag[64];
  unsigned n = 0;
  next(lexer); // $
  while (lexer->lookahead != '$') {
    if (n == 64 || !(n ? tag_char(lexer->lookahead) : tag_start(lexer->lookahead)))
      return false;
    tag[n++] = lexer->lookahead;
    next(lexer);
  }
  next(lexer); // $
  for (;;) {
    if (lexer->eof(lexer))
      break;
    if (lexer->lookahead != '$') {
      next(lexer);
      continue;
    }
    next(lexer);
    unsigned i = 0;
    while (i < n && lexer->lookahead == tag[i]) {
      next(lexer);
      i++;
    }
    if (i == n && lexer->lookahead == '$') {
      next(lexer);
      break;
    }
  }
  lexer->result_symbol = SQL_DOLLAR_STRING;
  return true;
}

static bool block_comment(TSLexer *lexer) {
  next(lexer); // /
  if (lexer->lookahead != '*')
    return false;
  next(lexer);
  unsigned depth = 1;
  while (depth > 0 && !lexer->eof(lexer)) {
    int32_t c = lexer->lookahead;
    next(lexer);
    if (c == '/' && lexer->lookahead == '*') {
      // mizzle reads three levels: deeper, the first /* is not a comment but / and *.
      if (depth == 3)
        return false;
      next(lexer);
      depth++;
    } else if (c == '*' && lexer->lookahead == '/') {
      next(lexer);
      depth--;
    }
  }
  lexer->result_symbol = SQL_BLOCK_COMMENT;
  return true;
}

void *tree_sitter_mizzle_external_scanner_create(void) { return NULL; }

void tree_sitter_mizzle_external_scanner_destroy(void *payload) { (void)payload; }

unsigned tree_sitter_mizzle_external_scanner_serialize(void *payload, char *buffer) {
  (void)payload;
  (void)buffer;
  return 0;
}

void tree_sitter_mizzle_external_scanner_deserialize(void *payload, const char *buffer,
                                                     unsigned length) {
  (void)payload;
  (void)buffer;
  (void)length;
}

bool tree_sitter_mizzle_external_scanner_scan(void *payload, TSLexer *lexer,
                                              const bool *valid_symbols) {
  (void)payload;
  if (valid_symbols[ERROR_SENTINEL])
    return false; // error recovery
  while (space(lexer->lookahead))
    lexer->advance(lexer, true);
  if (lexer->lookahead == '$' && valid_symbols[SQL_DOLLAR_STRING])
    return dollar_string(lexer);
  if (lexer->lookahead == '/' && valid_symbols[SQL_BLOCK_COMMENT])
    return block_comment(lexer);
  return false;
}
