module.exports = function ({ types: t }) {
  return {
    visitor: {
      ImportDeclaration(path, state) {
        const { node } = path;
        const id = node.source.value;

        // Simplified behavior: if the import path does not start with "/" or ".", 
        // treat it as a third-party module. Alias and other edge cases are not handled.
        //import React from "react" → import React from "/@modules/react"
        if (/^[^\/\.]/.test(id)) {
          node.source = t.stringLiteral("/@modules/" + id);
        }
      },
    },
  };
};
