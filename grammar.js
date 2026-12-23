/**
 * Tree-sitter grammar for the .mizzle schema language
 * (https://mizzle.readthedocs.io/en/latest/guide/schema-language/).
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const sep = (rule, by) => seq(rule, repeat(seq(by, rule)))

module.exports = grammar({
  name: "mizzle",

  extras: ($) => [/\s/, $.comment],

  // src/scanner.c: they need a closing tag that matches the opening one, and nesting.
  externals: ($) => [$.sql_dollar_string, $.sql_block_comment, $._error_sentinel],

  word: ($) => $.identifier,

  rules: {
    source_file: ($) => repeat(choice($.enum, $.role, $.table, $.view)),

    enum: ($) =>
      seq(
        "enum",
        field("name", $.qualified_name),
        "{",
        repeat(seq($.enum_value, optional(","))),
        "}",
      ),

    enum_value: ($) => choice($.identifier, $.quoted_identifier, $.string),

    role: ($) => seq("role", field("name", $._name), repeat($.attribute)),

    table: ($) =>
      seq("table", field("name", $.qualified_name), repeat($.attribute), $.body),

    view: ($) =>
      seq(
        "view",
        field("name", $.qualified_name),
        repeat($.attribute),
        $.body,
        "as",
        field("query", $.sql),
      ),

    body: ($) => seq("{", repeat(choice($.column, $.table_attribute)), "}"),

    column: ($) =>
      seq(
        field("name", $._name),
        field("type", $.type),
        repeat(choice($.attribute, $.reference)),
      ),

    type: ($) =>
      seq(
        field("name", $.qualified_name),
        optional($.type_arguments),
        repeat($.array),
        optional($.nullable),
      ),

    type_arguments: ($) => seq("(", sep($.number, ","), ")"),

    array: (_) => seq("[", "]"),

    nullable: (_) => "?",

    reference: ($) =>
      seq("->", field("target", $.qualified_name), optional($.arguments)),

    attribute: ($) =>
      seq("@", field("name", $.identifier), optional($.arguments)),

    table_attribute: ($) =>
      seq(
        "@@",
        field("name", $.identifier),
        optional($.arguments),
        repeat(choice($.attribute, $.reference)),
      ),

    // Text inside ( ) is SQL or a list of names: kept loose, balanced on parentheses.
    arguments: ($) => seq("(", repeat($._item), ")"),

    sql: ($) => seq("(", repeat($._item), ")"),

    _item: ($) =>
      choice(
        $.arguments,
        $.string,
        $.sql_string,
        $.sql_dollar_string,
        $.quoted_identifier,
        $.number,
        alias($._sql_identifier, $.identifier),
        $.punctuation,
        alias($._slashes, $.punctuation),
        $.sql_comment,
        $.sql_block_comment,
      ),

    // Inside ( ) the text is SQL, as mizzle reads it: `//` is SQL (not a comment) and
    // `--` starts a SQL comment, whose `)` closes nothing. Their precedence beats the
    // `//` comment, which is only valid outside ( ). A `--` or `)` in a string or a /* */
    // comment is text, and a name may have any letters and `$`.
    _slashes: (_) => token(prec(1, "//")),

    sql_comment: (_) => token(prec(1, seq("--", /[^\n]*/))),

    qualified_name: ($) => sep($._name, "."),

    _name: ($) => choice($.identifier, $.quoted_identifier),

    identifier: (_) => /[A-Za-z_][A-Za-z0-9_]*/,

    _sql_identifier: (_) => /[\p{L}\p{Nl}\p{No}_][\p{L}\p{N}\p{M}\u200c\u200d_$]*/, // marks: Hindi, Thai

    quoted_identifier: (_) => token(seq("`", repeat(choice(/[^`\n]/, "``")), "`")),

    string: (_) => token(seq('"', repeat(choice(/[^"\\\n]/, /\\./)), '"')),

    sql_string: (_) =>
      token(
        choice(
          seq("'", repeat(choice(/[^'\n]/, "''")), "'"),
          seq(/[Ee]'/, repeat(choice(/[^'\\\n]/, /\\./, "''")), "'"),
        ),
      ),

    number: (_) => /\p{Nd}+(\.\p{Nd}+)?/, // any digits, as mizzle reads them

    // One character at a time, so that a -- or /* right after an operator starts a comment.
    punctuation: (_) => token(prec(-1, /[^()\s"'`\p{L}\p{N}_]/)),

    comment: (_) => token(seq("//", /[^\n]*/)),
  },
})
