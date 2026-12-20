["enum" "table" "view" "role" "as"] @keyword

[(comment) (sql_comment) (sql_block_comment)] @comment

[(string) (sql_string) (sql_dollar_string)] @string

(number) @number

(enum name: (qualified_name) @type)
(enum_value) @constant
(table name: (qualified_name) @type)
(view name: (qualified_name) @type)
(role name: (_) @type)

(column name: (_) @property)
(type name: (qualified_name) @type.builtin)
(nullable) @operator
(reference "->" @operator)
(reference target: (qualified_name) @type)

(attribute "@" @attribute name: (identifier) @attribute)
(table_attribute "@@" @attribute name: (identifier) @attribute)

; now(), lower(name): a function call inside ( )
(arguments (identifier) @function . (arguments))
(sql (identifier) @function . (arguments))

["(" ")" "{" "}" "[" "]"] @punctuation.bracket
["," "."] @punctuation.delimiter
(punctuation) @operator
