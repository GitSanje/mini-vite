
// This code implements a simplified version of Vite,
//  a modern frontend build tool. It handles:

//1. Serving static files.

//2. Transforming JSX to plain JavaScript.
//3.  Pre-building CommonJS (CJS) dependencies like React into ES Modules (ESM).
//4.  Rewriting import paths for third-party modules so the browser can fetch them correctly.


const path = require("path");
const fs = require("fs");
const Koa = require("koa");
const KoaStatic = require("koa-static");
const customAliasPlugin = require("./babel-plugin-custom-alias");
const babel = require("@babel/core");

function createServer() {
    //The “Onion” Middleware Model
    const app = new Koa()

     
    const context = {
        app,
        rootPath: process.cwd()+'/_example',
    }

    const resolvePlugins = [
        moduleRewirePlugin, // rewrite import paths like 'react' → '/@modules/react'
        moduleResolvePlugin, // serve code for /@modules/*
        serverStaticPlugin,  // static file serving plugin
    ];
     //registers middleware
    resolvePlugins.forEach((plugin) => plugin(context));

    setupDevDepsAssets(process.cwd()+'/_example');

    app.listen(8000, () => {
        console.log("mini-vite server running on http://localhost:8000");
    });

}

createServer()

function moduleRewirePlugin({ app, context }) {
    app.use(async (ctx, next) => {
        await next();
        if (ctx.body && ctx.response.is("jsx")) {
       
            const jsxCode = await readBody(ctx.body);

            const transformedCode = babel.transform(jsxCode, {
                plugins: [
                    //Converts JSX syntax like <div>Hello</div> into React.createElement(...).
                    "@babel/plugin-transform-react-jsx-development", // enable JSX transform
                    customAliasPlugin, // rewrite import paths
                ],
            }).code;
           console.log("transformedCode: ",transformedCode);
           
            ctx.type = "application/javascript";
            ctx.body = transformedCode;
        }
    });
}
function transformJsx(jsxCode) {
  const babel = require('@babel/core')

  const options = {
    // presets: ['@babel/preset-env'], // Do not use @babel/preset-env here as it will convert all code to ES5, including imports
    plugins: [
      [
        '@babel/plugin-transform-react-jsx',
        {
          pragma: 'React.createElement',
          pragmaFrag: 'React.Fragment',
        },
      ],
    ],
  }

  const { code } = babel.transform(jsxCode, options)

  return code
}


const regex = /^\/@modules\//;
function moduleResolvePlugin({ app, context }) {
    app.use(async (ctx, next) => {
        console.log(`path:${ctx.path}`);
        
        if (!regex.test(ctx.path)) {
            return next();
        }
        const id = ctx.path.replace(regex, "");
        console.log("id", id);

        ctx.type = "application/javascript";

        const content = fs.readFileSync(mapping[id].targetPath, "utf-8");

        ctx.body = content;
    });
}

function serverStaticPlugin({ app, rootPath }) {
    app.use(KoaStatic(rootPath));
    app.use(KoaStatic(rootPath, "/public"));
}
function readBody(stream) {
    return new Promise((resolve, reject) => {
        if (!stream.readable) {
            resolve(stream);
        } else {
            let res = "";
            //Streams emit chunks of data via the "data" event.
            stream.on("data", (data) => {
                res += data;
            });
            stream.on("end", () => {
                resolve(res);
            });
            stream.on("error", (err) => {
                reject(err);
            });
        }
    });
}



/**
 * Dependency pre-build: convert third-party libraries such as react, react-dom, and scheduler into ES Modules and write them into a temporary development folder.
 * @param {*} rootPath
 */
function setupDevDepsAssets(rootPath) {
 
    const tempDevDir = path.resolve(rootPath, "node_modules", ".mini-vite");

    if (!fs.existsSync(tempDevDir)) {
        fs.mkdirSync(tempDevDir);
    }

    mapping = {
        react: {
            sourcePath: path.resolve(
                rootPath,
                "node_modules/react/cjs/react.development.js"
            ),
            targetPath: path.resolve(tempDevDir, "react.js"),
        },
        "react-dom/client": {
            sourcePath: path.resolve(
                rootPath,
                "node_modules/react-dom/cjs/react-dom.development.js"
            ),
            targetPath: path.resolve(tempDevDir, "react-dom.js"),
        },
        scheduler: {
            sourcePath: path.resolve(
                rootPath,
                "node_modules/scheduler/cjs/scheduler.development.js"
            ),
            targetPath: path.resolve(tempDevDir, "scheduler.js"),
        },
        ['react/jsx-dev-runtime']: {
            sourcePath: path.resolve(
                rootPath,
                "node_modules/react/cjs/react-jsx-dev-runtime.development.js"
            ),
            targetPath: path.resolve(tempDevDir, "jsx-dev-runtime.js"),
        },
    };


    Object.keys(mapping).forEach((key) => {
        const { sourcePath, targetPath } = mapping[key];
        transformCjsToEsm(sourcePath, targetPath);
    })

    //some third-party libraries (like React) do not provide ESM versions, so we convert them.
    function transformCjsToEsm(sourcePath, targetPath) {
        // 1. Read original CJS code
        const content = fs.readFileSync(sourcePath, "utf-8");
        // 2. Transform `require` to `import`
        const transformedCode = babel.transform(content, {
            plugins: ["transform-commonjs"],
        }).code;
        // 3. Rewrite import paths → prefix with "/@modules/"
        const pathRewritedCode = babel.transform(transformedCode, {
            plugins: [customAliasPlugin],
        }).code;

        fs.writeFileSync(targetPath, pathRewritedCode);
    }
}