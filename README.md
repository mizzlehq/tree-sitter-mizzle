# tree-sitter-mizzle

[Tree-sitter](https://tree-sitter.github.io/) grammar for the
[`.mizzle` schema language](https://mizzle.readthedocs.io/en/latest/guide/schema-language/)
of [mizzle](https://github.com/mizzlehq/mizzle), a typed async ORM for PostgreSQL.

```
enum role { admin, member }

table users {
  id    serial       @id
  email varchar(255) @unique
  role  role         @default(member)
}
```

It gives editors colors for `.mizzle` files. The
[Zed extension](https://github.com/mizzlehq/mizzle-zed) uses it.

- `queries/highlights.scm`: colors.
- `queries/injections.scm`: the query of a view is SQL.

The grammar is loose on purpose: text inside `( )` is SQL or a list of names, and it is
only balanced on parentheses. Inside `( )`, `--` starts a SQL comment and `//` is SQL,
as mizzle reads it; outside, `//` starts a comment. A `--` or `)` in a `$$` / `$tag$`
string, an `E'...'` string or a `/* */` comment (they nest) is text; `src/scanner.c`
reads the `$$` strings and `/* */` comments. For errors and formatting, use `mizzle lsp` and
`mizzle format`.

## Develop

```bash
tree-sitter generate   # after a change to grammar.js; commit src/ too
tree-sitter test       # test/corpus (trees) and test/highlight (colors)
```

## License

[MIT](LICENSE)
