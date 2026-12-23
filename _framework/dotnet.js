//! Licensed to the .NET Foundation under one or more agreements.
//! The .NET Foundation licenses this file to you under the MIT license.

const e=()=>(async()=>{try{return new WebAssembly.Module(Uint8Array.from(atob("AGFzbQEAAAABBAFgAAADAgEAChABDgACaR9AAQMAAAsACxoL"),e=>e.codePointAt(0))),!0}catch(e){return!1}})(),o=async()=>WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,15,1,13,0,65,1,253,15,65,2,253,15,253,128,2,11])),t=async()=>WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11])),n=Symbol.for("wasm promise_control");function r(e,o){let t=null;const r=new Promise(function(n,r){t={isDone:!1,promise:null,resolve:o=>{t.isDone||(t.isDone=!0,n(o),e&&e())},reject:e=>{t.isDone||(t.isDone=!0,r(e),o&&o())}}});t.promise=r;const s=r;return s[n]=t,{promise:s,promise_control:t}}function s(e){return e[n]}function i(e){e&&function(e){return void 0!==e[n]}(e)||We(!1,"Promise is not controllable")}const a="__mono_message__",l=["debug","log","trace","warn","info","error"],c="MONO_WASM: ";let d,u,f,m,g,p;function h(e){m=e}function b(e){if(ke.diagnosticTracing){const o="function"==typeof e?e():e;console.debug(c+o)}}function w(e,...o){console.info(c+e,...o)}function y(e,...o){console.info(e,...o)}function v(e,...o){console.warn(c+e,...o)}function _(e,...o){if(o&&o.length>0&&o[0]&&"object"==typeof o[0]){if(o[0].silent)return;if(o[0].toString)return void console.error(c+e,o[0].toString())}console.error(c+e,...o)}function A(e,o,t){return function(...n){try{let r=n[0];if(void 0===r)r="undefined";else if(null===r)r="null";else if("function"==typeof r)r=r.toString();else if("string"!=typeof r)try{r=JSON.stringify(r)}catch(e){r=r.toString()}o(t?JSON.stringify({method:e,payload:r,arguments:n.slice(1)}):[e+r,...n.slice(1)])}catch(e){f.error(`proxyConsole failed: ${e}`)}}}function x(e,o,t){u=o,m=e,f={...o};const n=`${t}/console`.replace("https://","wss://").replace("http://","ws://");d=new WebSocket(n),d.addEventListener("error",R),d.addEventListener("close",j),function(){for(const e of l)u[e]=A(`console.${e}`,E,!0)}()}function T(e){let o=30;const t=()=>{d?0==d.bufferedAmount||0==o?(e&&y(e),function(){for(const e of l)u[e]=A(`console.${e}`,f.log,!1)}(),d.removeEventListener("error",R),d.removeEventListener("close",j),d.close(1e3,e),d=void 0):(o--,globalThis.setTimeout(t,100)):e&&f&&f.log(e)};t()}function E(e){d&&d.readyState===WebSocket.OPEN?d.send(e):f.log(e)}function R(e){f.error(`[${m}] proxy console websocket error: ${e}`,e)}function j(e){f.debug(`[${m}] proxy console websocket closed: ${e}`,e)}function D(){ke.preferredIcuAsset=C(ke.config);let e="invariant"==ke.config.globalizationMode;if(!e)if(ke.preferredIcuAsset)ke.diagnosticTracing&&b("ICU data archive(s) available, disabling invariant mode");else{if("custom"===ke.config.globalizationMode||"all"===ke.config.globalizationMode||"sharded"===ke.config.globalizationMode){const e="invariant globalization mode is inactive and no ICU data archives are available";throw _(`ERROR: ${e}`),new Error(e)}ke.diagnosticTracing&&b("ICU data archive(s) not available, using invariant globalization mode"),e=!0,ke.preferredIcuAsset=null}const o="DOTNET_SYSTEM_GLOBALIZATION_INVARIANT",t=ke.config.environmentVariables;if(void 0===t[o]&&e&&(t[o]="1"),void 0===t.TZ)try{const e=Intl.DateTimeFormat().resolvedOptions().timeZone||null;e&&(t.TZ=e)}catch(e){w("failed to detect timezone, will fallback to UTC")}}function C(e){var o;if((null===(o=e.resources)||void 0===o?void 0:o.icu)&&"invariant"!=e.globalizationMode){const o=e.applicationCulture||(Me?globalThis.navigator&&globalThis.navigator.languages&&globalThis.navigator.languages[0]:Intl.DateTimeFormat().resolvedOptions().locale);e.applicationCulture||(e.applicationCulture=o);const t=e.resources.icu;let n=null;if("custom"===e.globalizationMode){if(t.length>=1)return t[0].name}else o&&"all"!==e.globalizationMode?"sharded"===e.globalizationMode&&(n=function(e){const o=e.split("-")[0];return"en"===o||["fr","fr-FR","it","it-IT","de","de-DE","es","es-ES"].includes(e)?"icudt_EFIGS.dat":["zh","ko","ja"].includes(o)?"icudt_CJK.dat":"icudt_no_CJK.dat"}(o)):n="icudt.dat";if(n)for(let e=0;e<t.length;e++){const o=t[e];if(o.virtualPath===n)return o.name}}return e.globalizationMode="invariant",null}(new Date).valueOf();const M=class{constructor(e){this.url=e}toString(){return this.url}};async function S(e){if(Se&&"function"!=typeof globalThis.atob){const e="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";globalThis.atob=o=>{const t=String(o).replace(/=+$/,"");let n="";for(let o=0,r=0,s=0;s<t.length;s++){const i=e.indexOf(t.charAt(s));-1!==i&&(r=o%4?64*r+i:i,o++%4&&(n+=String.fromCharCode(255&r>>(-2*o&6))))}return n}}if(Re){const e=await import(/*! webpackIgnore: true */"process"),o=14;if(e.versions.node.split(".")[0]<o)throw new Error(`NodeJS at '${e.execPath}' has too low version '${e.versions.node}', please use at least ${o}.`)}const o=/*! webpackIgnore: true */import.meta.url,t=o.indexOf("?");var n;if(t>0&&(ke.modulesUniqueQuery=o.substring(t)),ke.scriptUrl=o.replace(/\\/g,"/").replace(/[?#].*/,""),ke.scriptDirectory=(n=ke.scriptUrl).slice(0,n.lastIndexOf("/"))+"/",ke.locateFile=e=>"URL"in globalThis&&globalThis.URL!==M?new URL(e,ke.scriptDirectory).toString():I(e)?e:ke.scriptDirectory+e,ke.fetch_like=U,ke.out=console.log,ke.err=console.error,ke.onDownloadResourceProgress=e.onDownloadResourceProgress,Me&&globalThis.navigator){const e=globalThis.navigator,o=e.userAgentData&&e.userAgentData.brands;o&&o.length>0?ke.isChromium=o.some(e=>"Google Chrome"===e.brand||"Microsoft Edge"===e.brand||"Chromium"===e.brand):e.userAgent&&(ke.isChromium=e.userAgent.includes("Chrome"),ke.isFirefox=e.userAgent.includes("Firefox"))}void 0===globalThis.URL&&(globalThis.URL=M)}async function U(e,o){try{const t="function"==typeof globalThis.fetch;if(Re){const n=e.startsWith("file://");if(!n&&t)return globalThis.fetch(e,o||{credentials:"same-origin"});g||(p=await import(/*! webpackIgnore: true */"url"),g=await import(/*! webpackIgnore: true */"fs")),n&&(e=p.fileURLToPath(e));const r=await g.promises.readFile(e);return{ok:!0,headers:{length:0,get:()=>null},url:e,arrayBuffer:()=>r,json:()=>JSON.parse(r),text:()=>{throw new Error("NotImplementedException")}}}if(t)return globalThis.fetch(e,o||{credentials:"same-origin"});if("function"==typeof read)return{ok:!0,url:e,headers:{length:0,get:()=>null},arrayBuffer:()=>new Uint8Array(read(e,"binary")),json:()=>JSON.parse(read(e,"utf8")),text:()=>read(e,"utf8")}}catch(o){return{ok:!1,url:e,status:500,headers:{length:0,get:()=>null},statusText:"ERR28: "+o,arrayBuffer:()=>{throw o},json:()=>{throw o},text:()=>{throw o}}}throw new Error("No fetch implementation available")}const P=/^[a-zA-Z][a-zA-Z\d+\-.]*?:\/\//,k=/[a-zA-Z]:[\\/]/;function I(e){return Re||Se?e.startsWith("/")||e.startsWith("\\")||-1!==e.indexOf("///")||k.test(e):P.test(e)}let O,$=0;const L=[],N=[],z=new Map,F={"js-module-runtime":!0,"js-module-dotnet":!0,"js-module-native":!0,"js-module-diagnostics":!0},W={...F,"js-module-library-initializer":!0},V={...F,dotnetwasm:!0,heap:!0,manifest:!0},B={...W,manifest:!0},J={...W,dotnetwasm:!0},H={dotnetwasm:!0,symbols:!0},Q={...W,dotnetwasm:!0,symbols:!0},q={symbols:!0};function G(e){return!("icu"==e.behavior&&e.name!=ke.preferredIcuAsset)}function Z(e,o,t){null!=o||(o=[]),We(1==o.length,`Expect to have one ${t} asset in resources`);const n=o[0];return n.behavior=t,K(n),e.push(n),n}function K(e){V[e.behavior]&&z.set(e.behavior,e)}function X(e){We(V[e],`Unknown single asset behavior ${e}`);const o=z.get(e);if(o&&!o.resolvedUrl)if(o.resolvedUrl=ke.locateFile(o.name),F[o.behavior]){const e=me(o);e?("string"!=typeof e&&We(!1,"loadBootResource response for 'dotnetjs' type should be a URL string"),o.resolvedUrl=e):o.resolvedUrl=le(o.resolvedUrl,o.behavior)}else if("dotnetwasm"!==o.behavior)throw new Error(`Unknown single asset behavior ${e}`);return o}function Y(e){const o=X(e);return We(o,`Single asset for ${e} not found`),o}let ee=!1;async function oe(){if(!ee){ee=!0,ke.diagnosticTracing&&b("mono_download_assets");try{const e=[],o=[],t=(e,o)=>{!Q[e.behavior]&&G(e)&&ke.expected_instantiated_assets_count++,!J[e.behavior]&&G(e)&&(ke.expected_downloaded_assets_count++,o.push(se(e)))};for(const o of L)t(o,e);for(const e of N)t(e,o);ke.allDownloadsQueued.promise_control.resolve(),Promise.all([...e,...o]).then(()=>{ke.allDownloadsFinished.promise_control.resolve()}).catch(e=>{throw ke.err("Error in mono_download_assets: "+e),Xe(1,e),e}),await ke.runtimeModuleLoaded.promise;const n=async e=>{const o=await e;if(H[o.behavior])return"symbols"===o.behavior&&(await Pe.instantiate_symbols_asset(o),ge(o)),void++ke.actual_downloaded_assets_count;if(o.buffer){if(!Q[o.behavior]){o.buffer&&"object"==typeof o.buffer||We(!1,"asset buffer must be array-like or buffer-like or promise of these"),"string"!=typeof o.resolvedUrl&&We(!1,"resolvedUrl must be string");const e=o.resolvedUrl,t=await o.buffer,n=new Uint8Array(t);ge(o),await Pe.beforeOnRuntimeInitialized.promise,await Pe.afterInstantiateWasm.promise,Pe.instantiate_asset(o,e,n)}}else o.isOptional||We(!1,"Expected asset to have the downloaded buffer"),!J[o.behavior]&&G(o)&&ke.expected_downloaded_assets_count--,!Q[o.behavior]&&G(o)&&ke.expected_instantiated_assets_count--},r=[],s=[];for(const o of e)r.push(n(o));for(const e of o)s.push(n(e));Promise.all(r).then(()=>{Ce||Pe.coreAssetsInMemory.promise_control.resolve()}).catch(e=>{throw ke.err("Error in mono_download_assets: "+e),Xe(1,e),e}),Promise.all(s).then(async()=>{Ce||(await Pe.coreAssetsInMemory.promise,Pe.allAssetsInMemory.promise_control.resolve())}).catch(e=>{throw ke.err("Error in mono_download_assets: "+e),Xe(1,e),e})}catch(e){throw ke.err("Error in mono_download_assets: "+e),e}}}let te=!1;function ne(){if(te)return;te=!0;const e=ke.config,o=[];if(e.assets)for(const o of e.assets)"object"!=typeof o&&We(!1,`asset must be object, it was ${typeof o} : ${o}`),"string"!=typeof o.behavior&&We(!1,"asset behavior must be known string"),"string"!=typeof o.name&&We(!1,"asset name must be string"),o.resolvedUrl&&"string"!=typeof o.resolvedUrl&&We(!1,"asset resolvedUrl could be string"),o.hash&&"string"!=typeof o.hash&&We(!1,"asset resolvedUrl could be string"),o.pendingDownload&&"object"!=typeof o.pendingDownload&&We(!1,"asset pendingDownload could be object"),o.isCore?L.push(o):N.push(o),K(o);else if(e.resources){const t=e.resources;t.wasmNative||We(!1,"resources.wasmNative must be defined"),t.jsModuleNative||We(!1,"resources.jsModuleNative must be defined"),t.jsModuleRuntime||We(!1,"resources.jsModuleRuntime must be defined"),Z(N,t.wasmNative,"dotnetwasm"),Z(o,t.jsModuleNative,"js-module-native"),Z(o,t.jsModuleRuntime,"js-module-runtime"),t.jsModuleDiagnostics&&Z(o,t.jsModuleDiagnostics,"js-module-diagnostics");const n=(e,o,t)=>{const n=e;n.behavior=o,t?(n.isCore=!0,L.push(n)):N.push(n)};if(t.coreAssembly)for(let e=0;e<t.coreAssembly.length;e++)n(t.coreAssembly[e],"assembly",!0);if(t.assembly)for(let e=0;e<t.assembly.length;e++)n(t.assembly[e],"assembly",!t.coreAssembly);if(0!=e.debugLevel&&ke.isDebuggingSupported()){if(t.corePdb)for(let e=0;e<t.corePdb.length;e++)n(t.corePdb[e],"pdb",!0);if(t.pdb)for(let e=0;e<t.pdb.length;e++)n(t.pdb[e],"pdb",!t.corePdb)}if(e.loadAllSatelliteResources&&t.satelliteResources)for(const e in t.satelliteResources)for(let o=0;o<t.satelliteResources[e].length;o++){const r=t.satelliteResources[e][o];r.culture=e,n(r,"resource",!t.coreAssembly)}if(t.coreVfs)for(let e=0;e<t.coreVfs.length;e++)n(t.coreVfs[e],"vfs",!0);if(t.vfs)for(let e=0;e<t.vfs.length;e++)n(t.vfs[e],"vfs",!t.coreVfs);const r=C(e);if(r&&t.icu)for(let e=0;e<t.icu.length;e++){const o=t.icu[e];o.name===r&&n(o,"icu",!1)}if(t.wasmSymbols)for(let e=0;e<t.wasmSymbols.length;e++)n(t.wasmSymbols[e],"symbols",!1)}if(e.appsettings)for(let o=0;o<e.appsettings.length;o++){const t=e.appsettings[o],n=pe(t);"appsettings.json"!==n&&n!==`appsettings.${e.applicationEnvironment}.json`||N.push({name:t,behavior:"vfs",cache:"no-cache",useCredentials:!0})}e.assets=[...L,...N,...o]}async function re(e){const o=await se(e);return await o.pendingDownloadInternal.response,o.buffer}async function se(e){try{return await ie(e)}catch(o){if(!ke.enableDownloadRetry)throw o;if(Se||Re)throw o;if(e.pendingDownload&&e.pendingDownloadInternal==e.pendingDownload)throw o;if(e.resolvedUrl&&-1!=e.resolvedUrl.indexOf("file://"))throw o;const t="force-cache"===e.cache;if(o&&404==o.status&&!t)throw o;t&&(e.cache="reload"),e.pendingDownloadInternal=void 0,await ke.allDownloadsQueued.promise;try{return ke.diagnosticTracing&&b(`Retrying download '${e.name}'`),await ie(e)}catch(o){if(t&&o instanceof Error&&"status"in o&&404===o.status)throw o;return e.pendingDownloadInternal=void 0,await new Promise(e=>globalThis.setTimeout(e,100)),ke.diagnosticTracing&&b(`Retrying download (2) '${e.name}' after delay`),await ie(e)}}}async function ie(e){for(;O;)await O.promise;try{++$,$==ke.maxParallelDownloads&&(ke.diagnosticTracing&&b("Throttling further parallel downloads"),O=r());const o=await async function(e){if(e.pendingDownload&&(e.pendingDownloadInternal=e.pendingDownload),e.pendingDownloadInternal&&e.pendingDownloadInternal.response)return e.pendingDownloadInternal.response;if(e.buffer){const o=await e.buffer;return e.resolvedUrl||(e.resolvedUrl="undefined://"+e.name),e.pendingDownloadInternal={url:e.resolvedUrl,name:e.name,response:Promise.resolve({ok:!0,arrayBuffer:()=>o,json:()=>JSON.parse(new TextDecoder("utf-8").decode(o)),text:()=>new TextDecoder("utf-8").decode(o),headers:{get:()=>{}}})},e.pendingDownloadInternal.response}const o=e.loadRemote&&ke.config.remoteSources?ke.config.remoteSources:[""];let t;for(let n of o){n=n.trim(),"./"===n&&(n="");const o=ae(e,n);e.name===o?ke.diagnosticTracing&&b(`Attempting to download '${o}'`):ke.diagnosticTracing&&b(`Attempting to download '${o}' for ${e.name}`);try{e.resolvedUrl=o;const n=ue(e);if(e.pendingDownloadInternal=n,t=await n.response,!t||!t.ok)continue;return t}catch(e){t||(t={ok:!1,url:o,status:0,statusText:""+e});continue}}const n=e.isOptional||e.name.match(/\.pdb$/)&&ke.config.ignorePdbLoadErrors;if(t||We(!1,`Response undefined ${e.name}`),!n){const o=new Error(`download '${t.url}' for ${e.name} failed ${t.status} ${t.statusText}`);throw o.status=t.status,o}w(`optional download '${t.url}' for ${e.name} failed ${t.status} ${t.statusText}`)}(e);if(!o)return e;const t=("force-cache"===e.cache||"reload"===e.cache)&&"vfs"!==e.behavior&&"symbols"!==e.behavior;if(t&&"0"===o.headers.get("Content-Length"))throw new Error(`Failed to load resource '${e.name}': empty response`);if(H[e.behavior])return e;const n=await o.arrayBuffer();if(t&&0===n.byteLength)throw new Error(`Failed to load resource '${e.name}': empty response`);return e.buffer=n,++ke.actual_downloaded_assets_count,e}finally{if(--$,O&&$==ke.maxParallelDownloads-1){ke.diagnosticTracing&&b("Resuming more parallel downloads");const e=O;O=void 0,e.promise_control.resolve()}}}function ae(e,o){let t;return null==o&&We(!1,`sourcePrefix must be provided for ${e.name}`),e.resolvedUrl?t=e.resolvedUrl:(t=""===o?"assembly"===e.behavior||"pdb"===e.behavior?e.name:"resource"===e.behavior&&e.culture&&""!==e.culture?`${e.culture}/${e.name}`:e.name:o+e.name,t=le(ke.locateFile(t),e.behavior)),t&&"string"==typeof t||We(!1,"attemptUrl need to be path or url string"),t}function le(e,o){return ke.modulesUniqueQuery&&B[o]&&(e+=ke.modulesUniqueQuery),e}const ce=new Set,de=new Set;function ue(e){try{e.resolvedUrl||We(!1,"Request's resolvedUrl must be set");const o=function(e){let o=e.resolvedUrl;if(ke.loadBootResource){const t=me(e);if(t instanceof Promise)return t;"string"==typeof t&&(o=t)}const t={};return e.cache?t.cache=e.cache:ke.config.disableNoCacheFetch||(t.cache="no-cache"),e.useCredentials?t.credentials="include":!ke.config.disableIntegrityCheck&&e.hash&&(t.integrity=e.hash),ke.fetch_like(o,t)}(e),t={name:e.name,url:e.resolvedUrl,response:o};return de.add(e.name),t.response=t.response.then(o=>{var t;return ce.has(e.name)||("assembly"==e.behavior&&ke.loadedAssemblies.push(e.name),null===(t=ke.onDownloadResourceProgress)||void 0===t||t.call(ke,ce.size+1,de.size),ce.add(e.name)),o}),t}catch(o){const t={ok:!1,url:e.resolvedUrl,status:500,statusText:"ERR29: "+o,arrayBuffer:()=>{throw o},json:()=>{throw o}};return{name:e.name,url:e.resolvedUrl,response:Promise.resolve(t)}}}const fe={resource:"assembly",assembly:"assembly",pdb:"pdb",icu:"globalization",vfs:"configuration",manifest:"manifest",dotnetwasm:"dotnetwasm","js-module-dotnet":"dotnetjs","js-module-native":"dotnetjs","js-module-runtime":"dotnetjs"};function me(e){var o;if(ke.loadBootResource){const t=null!==(o=e.hash)&&void 0!==o?o:"",n=e.resolvedUrl,r=fe[e.behavior];if(r){const o=ke.loadBootResource(r,e.name,n,t,e.behavior);return"string"==typeof o?function(e){return"string"!=typeof e&&We(!1,"url must be a string"),!I(e)&&0!==e.indexOf("./")&&0!==e.indexOf("../")&&globalThis.URL&&globalThis.document&&globalThis.document.baseURI&&(e=new URL(e,globalThis.document.baseURI).toString()),e}(o):o}}}function ge(e){e.pendingDownloadInternal=null,e.pendingDownload=null,e.buffer=null,e.moduleExports=null}function pe(e){let o=e.lastIndexOf("/");return o>=0&&o++,e.substring(o)}async function he(e){e&&await Promise.all((null!=e?e:[]).map(e=>async function(e){try{const o=e.name;if(!e.moduleExports){const t=le(ke.locateFile(o),"js-module-library-initializer");ke.diagnosticTracing&&b(`Attempting to import '${t}' for ${e}`),e.moduleExports=await import(/*! webpackIgnore: true */t)}ke.libraryInitializers.push({scriptName:o,exports:e.moduleExports})}catch(o){v(`Failed to import library initializer '${e}': ${o}`)}}(e)))}async function be(e,o){if(!ke.libraryInitializers)return;const t=[];for(let n=0;n<ke.libraryInitializers.length;n++){const r=ke.libraryInitializers[n];r.exports[e]&&t.push(we(r.scriptName,e,()=>r.exports[e](...o)))}await Promise.all(t)}async function we(e,o,t){try{await t()}catch(t){throw v(`Failed to invoke '${o}' on library initializer '${e}': ${t}`),Xe(1,t),t}}function ye(e,o){if(e===o)return e;const t={...o};return void 0!==t.assets&&t.assets!==e.assets&&(t.assets=[...e.assets||[],...t.assets||[]]),void 0!==t.resources&&(t.resources=_e(e.resources||{assembly:[],jsModuleNative:[],jsModuleRuntime:[],wasmNative:[]},t.resources)),void 0!==t.environmentVariables&&(t.environmentVariables={...e.environmentVariables||{},...t.environmentVariables||{}}),void 0!==t.runtimeOptions&&t.runtimeOptions!==e.runtimeOptions&&(t.runtimeOptions=[...e.runtimeOptions||[],...t.runtimeOptions||[]]),Object.assign(e,t)}function ve(e,o){if(e===o)return e;const t={...o};return t.config&&(e.config||(e.config={}),t.config=ye(e.config,t.config)),Object.assign(e,t)}function _e(e,o){if(e===o)return e;const t={...o};return void 0!==t.coreAssembly&&(t.coreAssembly=[...e.coreAssembly||[],...t.coreAssembly||[]]),void 0!==t.assembly&&(t.assembly=[...e.assembly||[],...t.assembly||[]]),void 0!==t.lazyAssembly&&(t.lazyAssembly=[...e.lazyAssembly||[],...t.lazyAssembly||[]]),void 0!==t.corePdb&&(t.corePdb=[...e.corePdb||[],...t.corePdb||[]]),void 0!==t.pdb&&(t.pdb=[...e.pdb||[],...t.pdb||[]]),void 0!==t.jsModuleNative&&(t.jsModuleNative=[...e.jsModuleNative||[],...t.jsModuleNative||[]]),void 0!==t.jsModuleDiagnostics&&(t.jsModuleDiagnostics=[...e.jsModuleDiagnostics||[],...t.jsModuleDiagnostics||[]]),void 0!==t.jsModuleRuntime&&(t.jsModuleRuntime=[...e.jsModuleRuntime||[],...t.jsModuleRuntime||[]]),void 0!==t.wasmSymbols&&(t.wasmSymbols=[...e.wasmSymbols||[],...t.wasmSymbols||[]]),void 0!==t.wasmNative&&(t.wasmNative=[...e.wasmNative||[],...t.wasmNative||[]]),void 0!==t.icu&&(t.icu=[...e.icu||[],...t.icu||[]]),void 0!==t.satelliteResources&&(t.satelliteResources=function(e,o){if(e===o)return e;for(const t in o)e[t]=[...e[t]||[],...o[t]||[]];return e}(e.satelliteResources||{},t.satelliteResources||{})),void 0!==t.modulesAfterConfigLoaded&&(t.modulesAfterConfigLoaded=[...e.modulesAfterConfigLoaded||[],...t.modulesAfterConfigLoaded||[]]),void 0!==t.modulesAfterRuntimeReady&&(t.modulesAfterRuntimeReady=[...e.modulesAfterRuntimeReady||[],...t.modulesAfterRuntimeReady||[]]),void 0!==t.extensions&&(t.extensions={...e.extensions||{},...t.extensions||{}}),void 0!==t.vfs&&(t.vfs=[...e.vfs||[],...t.vfs||[]]),Object.assign(e,t)}function Ae(){const e=ke.config;if(e.environmentVariables=e.environmentVariables||{},e.runtimeOptions=e.runtimeOptions||[],e.resources=e.resources||{assembly:[],jsModuleNative:[],jsModuleRuntime:[],wasmNative:[],vfs:[],satelliteResources:{}},e.assets){ke.diagnosticTracing&&b("config.assets is deprecated, use config.resources instead");for(const o of e.assets){const t={};switch(o.behavior){case"assembly":t.assembly=[o];break;case"pdb":t.pdb=[o];break;case"resource":t.satelliteResources={},t.satelliteResources[o.culture]=[o];break;case"icu":t.icu=[o];break;case"symbols":t.wasmSymbols=[o];break;case"vfs":t.vfs=[o];break;case"dotnetwasm":t.wasmNative=[o];break;case"js-module-runtime":t.jsModuleRuntime=[o];break;case"js-module-native":t.jsModuleNative=[o];break;case"js-module-diagnostics":t.jsModuleDiagnostics=[o];break;case"js-module-dotnet":break;default:throw new Error(`Unexpected behavior ${o.behavior} of asset ${o.name}`)}_e(e.resources,t)}}e.debugLevel,void 0===e.virtualWorkingDirectory&&(e.virtualWorkingDirectory=Ue),e.applicationEnvironment||(e.applicationEnvironment="Production"),e.applicationCulture&&(e.environmentVariables.LANG=`${e.applicationCulture}.UTF-8`),Pe.diagnosticTracing=ke.diagnosticTracing=!!e.diagnosticTracing,Pe.waitForDebugger=e.waitForDebugger,ke.maxParallelDownloads=e.maxParallelDownloads||ke.maxParallelDownloads,ke.enableDownloadRetry=void 0!==e.enableDownloadRetry?e.enableDownloadRetry:ke.enableDownloadRetry}let xe=!1;async function Te(e){var o;if(xe)await ke.afterConfigLoaded.promise;else try{if(xe=!0,Ae(),await he(null===(o=ke.config.resources)||void 0===o?void 0:o.modulesAfterConfigLoaded),await be("onRuntimeConfigLoaded",[ke.config]),e.onConfigLoaded)try{await e.onConfigLoaded(ke.config,Oe),Ae()}catch(e){throw _("onConfigLoaded() failed",e),e}Ae(),ke.afterConfigLoaded.promise_control.resolve(ke.config)}catch(o){const t=`Failed to initialize config ${o} ${null==o?void 0:o.stack}`;throw ke.config=e.config=Object.assign(ke.config,{message:t,error:o,isError:!0}),Xe(1,new Error(t)),o}}function Ee(){return!!globalThis.navigator&&(ke.isChromium||ke.isFirefox)}"function"==typeof importScripts&&(globalThis.dotnetSidecar=!0);const Re="object"==typeof process&&"object"==typeof process.versions&&"string"==typeof process.versions.node,je="function"==typeof importScripts,De=je&&"undefined"!=typeof dotnetSidecar,Ce=je&&!De,Me="object"==typeof window||je&&!Re,Se=!Me&&!Re,Ue="/";let Pe={},ke={},Ie={},Oe={},$e={},Le=!1;const Ne={},ze={config:Ne},Fe={mono:{},binding:{},internal:$e,module:ze,loaderHelpers:ke,runtimeHelpers:Pe,diagnosticHelpers:Ie,api:Oe};function We(e,o){if(e)return;const t="Assert failed: "+("function"==typeof o?o():o),n=new Error(t);_(t,n),Pe.nativeAbort(n)}function Ve(){return void 0!==ke.exitCode}function Be(){return Pe.runtimeReady&&!Ve()}function Je(){Ve()&&We(!1,`.NET runtime already exited with ${ke.exitCode} ${ke.exitReason}. You can use dotnet.runMain() which doesn't exit the runtime.`),Pe.runtimeReady||We(!1,".NET runtime didn't start yet. Please call dotnet.create() first.")}function He(){Me&&(globalThis.addEventListener("unhandledrejection",eo),globalThis.addEventListener("error",oo))}let Qe,qe;function Ge(){Qe=ze.onAbort,qe=ze.onExit,ze.onAbort=Ke,ze.onExit=Ze}function Ze(e){qe&&qe(e),Xe(e,ke.exitReason)}function Ke(e){Qe&&Qe(e||ke.exitReason),Xe(1,e||ke.exitReason)}function Xe(e,o){var t;const n=o&&"object"==typeof o;e=n&&"number"==typeof o.status?o.status:void 0===e?-1:e;const r=n&&"string"==typeof o.message?o.message:""+o;(o=n?o:Pe.ExitStatus?function(e,o){const t=new Pe.ExitStatus(e);return t.message=o,t.toString=()=>o,t}(e,r):new Error("Exit with code "+e+" "+r)).status=e,o.message||(o.message=r);const s=""+(o.stack||(new Error).stack);try{Object.defineProperty(o,"stack",{get:()=>s})}catch(e){}const i=!!o.silent;if(o.silent=!0,Ve())ke.diagnosticTracing&&b("mono_exit called after exit");else{try{ze.onAbort==Ke&&(ze.onAbort=Qe),ze.onExit==Ze&&(ze.onExit=qe),Me&&(globalThis.removeEventListener("unhandledrejection",eo),globalThis.removeEventListener("error",oo)),Pe.runtimeReady?(Pe.jiterpreter_dump_stats&&Pe.jiterpreter_dump_stats(!1),0===e&&(null===(t=ke.config)||void 0===t?void 0:t.interopCleanupOnExit)&&Pe.forceDisposeProxies(!0,!0)):(ke.diagnosticTracing&&b(`abort_startup, reason: ${o}`),function(e){ke.allDownloadsQueued.promise_control.reject(e),ke.allDownloadsFinished.promise_control.reject(e),ke.afterConfigLoaded.promise_control.reject(e),ke.wasmCompilePromise.promise_control.reject(e),ke.runtimeModuleLoaded.promise_control.reject(e),Pe.dotnetReady&&(Pe.dotnetReady.promise_control.reject(e),Pe.afterInstantiateWasm.promise_control.reject(e),Pe.afterPreRun.promise_control.reject(e),Pe.beforeOnRuntimeInitialized.promise_control.reject(e),Pe.afterOnRuntimeInitialized.promise_control.reject(e),Pe.afterPostRun.promise_control.reject(e))}(o))}catch(e){v("mono_exit A failed",e)}try{i||(function(e,o){if(0!==e&&o){const e=Pe.ExitStatus&&o instanceof Pe.ExitStatus?b:_;"string"==typeof o?e(o):(void 0===o.stack&&(o.stack=(new Error).stack+""),o.message?e(Pe.stringify_as_error_with_stack?Pe.stringify_as_error_with_stack(o.message+"\n"+o.stack):o.message+"\n"+o.stack):e(JSON.stringify(o)))}!Ce&&ke.config&&(ke.config.logExitCode?ke.config.forwardConsole?T("WASM EXIT "+e):y("WASM EXIT "+e):ke.config.forwardConsole&&T())}(e,o),function(e){if(Me&&!Ce&&ke.config&&ke.config.appendElementOnExit&&document){const o=document.createElement("label");o.id="tests_done",0!==e&&(o.style.background="red"),o.innerHTML=""+e,document.body.appendChild(o)}}(e))}catch(e){v("mono_exit B failed",e)}ke.exitCode=e,ke.exitReason||(ke.exitReason=o),!Ce&&Pe.runtimeReady&&ze.runtimeKeepalivePop()}if(ke.config&&ke.config.asyncFlushOnExit&&0===e)throw(async()=>{try{await async function(){if(Re)try{const e=await import(/*! webpackIgnore: true */"process"),o=e=>new Promise((o,t)=>{e.on("error",t),e.end("","utf8",o)}),t=o(e.stderr),n=o(e.stdout);let r;const s=new Promise(e=>{r=setTimeout(()=>e("timeout"),1e3)});await Promise.race([Promise.all([n,t]),s]),clearTimeout(r)}catch(e){_(`flushing std* streams failed: ${e}`)}}()}finally{Ye(e,o)}})(),o;Ye(e,o)}function Ye(e,o){if(Pe.runtimeReady&&Pe.nativeExit)try{Pe.nativeExit(e)}catch(e){!Pe.ExitStatus||e instanceof Pe.ExitStatus||v("set_exit_code_and_quit_now failed: "+e.toString())}if(0!==e||!Me)throw Re?process.exit(e):Pe.quit&&Pe.quit(e,o),o}function eo(e){to(e,e.reason,"rejection")}function oo(e){to(e,e.error,"error")}function to(e,o,t){e.preventDefault();try{o||(o=new Error("Unhandled "+t)),void 0===o.stack&&(o.stack=(new Error).stack),o.stack=o.stack+"",o.silent||(_("Unhandled error:",o),Xe(1,o))}catch(e){}}!function(n){if(Le)throw new Error("Loader module already loaded");Le=!0,Pe=n.runtimeHelpers,ke=n.loaderHelpers,Ie=n.diagnosticHelpers,Oe=n.api,$e=n.internal,Object.assign(Oe,{INTERNAL:$e,invokeLibraryInitializers:be}),Object.assign(n.module,{config:ye(Ne,{environmentVariables:{}})});const a={mono_wasm_bindings_is_ready:!1,config:n.module.config,diagnosticTracing:!1,nativeAbort:e=>{throw e||new Error("abort")},nativeExit:e=>{throw new Error("exit:"+e)}},l={gitHash:"d203efbcc95e6e682202de9bfe890a1bfd20a3f9",config:n.module.config,diagnosticTracing:!1,maxParallelDownloads:16,enableDownloadRetry:!0,_loaded_files:[],loadedFiles:[],loadedAssemblies:[],libraryInitializers:[],workerNextNumber:1,actual_downloaded_assets_count:0,actual_instantiated_assets_count:0,expected_downloaded_assets_count:0,expected_instantiated_assets_count:0,afterConfigLoaded:r(),allDownloadsQueued:r(),allDownloadsFinished:r(),wasmCompilePromise:r(),runtimeModuleLoaded:r(),loadingWorkers:r(),is_exited:Ve,is_runtime_running:Be,assert_runtime_running:Je,mono_exit:Xe,createPromiseController:r,getPromiseController:s,assertIsControllablePromise:i,mono_download_assets:oe,resolve_single_asset_path:Y,setup_proxy_console:x,set_thread_prefix:h,installUnhandledErrorHandler:He,retrieve_asset_download:re,invokeLibraryInitializers:be,isDebuggingSupported:Ee,exceptionsFinal:e,simd:t,relaxedSimd:o};Object.assign(Pe,a),Object.assign(ke,l)}(Fe);let no,ro,so,io=!1,ao=!1;async function lo(e){if(!ao){if(ao=!0,Me&&ke.config.forwardConsole&&void 0!==globalThis.WebSocket&&x("main",globalThis.console,globalThis.location.origin),ze||We(!1,"Null moduleConfig"),ke.config||We(!1,"Null moduleConfig.config"),"function"==typeof e){const o=e(Fe.api);if(o.ready)throw new Error("Module.ready couldn't be redefined.");Object.assign(ze,o),ve(ze,o)}else{if("object"!=typeof e)throw new Error("Can't use moduleFactory callback of createDotnetRuntime function.");ve(ze,e)}await S(ze)}}async function co(e){return await lo(e),ke.config.exitOnUnhandledError&&He(),Ge(),async function(){var e;await Te(ze),ne();const o=uo();(async function(){try{const e=Y("dotnetwasm");await se(e),e&&e.pendingDownloadInternal&&e.pendingDownloadInternal.response||We(!1,"Can't load dotnet.native.wasm");const o=await e.pendingDownloadInternal.response,t=o.headers&&o.headers.get?o.headers.get("Content-Type"):void 0;let n;if("function"==typeof WebAssembly.compileStreaming&&"application/wasm"===t)n=await WebAssembly.compileStreaming(o);else{Me&&"application/wasm"!==t&&v('WebAssembly resource does not have the expected content type "application/wasm", so falling back to slower ArrayBuffer instantiation.');const e=await o.arrayBuffer();ke.diagnosticTracing&&b("instantiate_wasm_module buffered"),n=Se?await Promise.resolve(new WebAssembly.Module(e)):await WebAssembly.compile(e)}e.pendingDownloadInternal=null,e.pendingDownload=null,e.buffer=null,e.moduleExports=null,ke.wasmCompilePromise.promise_control.resolve(n)}catch(e){ke.wasmCompilePromise.promise_control.reject(e)}})(),setTimeout(async()=>{try{D(),await oe()}catch(e){Xe(1,e)}},0);const t=await Promise.all(o);return await fo(t),await Pe.dotnetReady.promise,await he(null===(e=ke.config.resources)||void 0===e?void 0:e.modulesAfterRuntimeReady),await be("onRuntimeReady",[Fe.api]),Oe}()}function uo(){const e=Y("js-module-runtime"),o=Y("js-module-native");if(no&&ro)return[no,ro,so];"object"==typeof e.moduleExports?no=e.moduleExports:(ke.diagnosticTracing&&b(`Attempting to import '${e.resolvedUrl}' for ${e.name}`),no=import(/*! webpackIgnore: true */e.resolvedUrl)),"object"==typeof o.moduleExports?ro=o.moduleExports:(ke.diagnosticTracing&&b(`Attempting to import '${o.resolvedUrl}' for ${o.name}`),ro=import(/*! webpackIgnore: true */o.resolvedUrl));const t=X("js-module-diagnostics");return t&&("object"==typeof t.moduleExports?so=t.moduleExports:(ke.diagnosticTracing&&b(`Attempting to import '${t.resolvedUrl}' for ${t.name}`),so=import(/*! webpackIgnore: true */t.resolvedUrl))),[no,ro,so]}async function fo(e){const{initializeExports:o,initializeReplacements:t,configureRuntimeStartup:n,configureEmscriptenStartup:r,configureWorkerStartup:s,setRuntimeGlobals:i,passEmscriptenInternals:a}=e[0],{default:l}=e[1],c=e[2];i(Fe),o(Fe),c&&c.setRuntimeGlobals(Fe),await n(ze),ke.runtimeModuleLoaded.promise_control.resolve(),l(()=>(Object.assign(ze,{__dotnet_runtime:{initializeReplacements:t,configureEmscriptenStartup:r,configureWorkerStartup:s,passEmscriptenInternals:a}}),ze)).catch(e=>{if(e.message&&e.message.toLowerCase().includes("out of memory"))throw new Error(".NET runtime has failed to start, because too much memory was requested. Please decrease the memory by adjusting EmccMaximumHeapSize.");throw e})}Ce&&async function(){(function(){const e=new MessageChannel,o=e.port1,t=e.port2;o.addEventListener("message",e=>{!function(e){const o=JSON.parse(e.config),t=JSON.parse(e.monoThreadInfo);ze.config=o,ze.wasmModule=e.wasmModule,ze.wasmMemory=e.wasmMemory,ze.handlers=e.handlers,io?ke.diagnosticTracing&&b("mono config already received"):(ye(ke.config,o),Pe.monoThreadInfo=t,Ae(),ke.diagnosticTracing&&b("mono config received"),io=!0,ke.afterConfigLoaded.promise_control.resolve(ke.config),Me&&o.forwardConsole&&void 0!==globalThis.WebSocket&&ke.setup_proxy_console("worker-idle",console,globalThis.location.origin))}(e.data),o.close(),t.close()},{once:!0}),o.start(),self.postMessage({[a]:{monoCmd:"preload",port:t}},[t])})(),await ke.afterConfigLoaded.promise,function(){const e=ke.config;e.assets||We(!1,"config.assets must be defined");for(const o of e.assets)K(o),q[o.behavior]&&N.push(o)}();const e=uo(),o=await Promise.all(e);return globalThis.name="em-pthread",await fo(o),ke.config.exitOnUnhandledError&&He(),Ge(),Me&&ke.config.forwardConsole&&void 0!==globalThis.WebSocket&&x("main",globalThis.console,globalThis.location.origin),await S(ze),await oe(),self.dispatchEvent(new MessageEvent("message",{data:{cmd:1,handlers:ze.handlers,wasmMemory:ze.wasmMemory,wasmModule:ze.wasmModule}})),ze}().catch(e=>Xe(1,e));const mo=new class{withModuleConfig(e){try{return ve(ze,e),this}catch(e){throw Xe(1,e),e}}withInterpreterPgo(e,o){try{return ye(Ne,{interpreterPgo:e,interpreterPgoSaveDelay:o}),Ne.runtimeOptions?Ne.runtimeOptions.push("--interp-pgo-recording"):Ne.runtimeOptions=["--interp-pgo-recording"],this}catch(e){throw Xe(1,e),e}}withConfig(e){try{return ye(Ne,e),this}catch(e){throw Xe(1,e),e}}withConfigSrc(e){return this}withVirtualWorkingDirectory(e){try{return e&&"string"==typeof e||We(!1,"must be directory path"),ye(Ne,{virtualWorkingDirectory:e}),this}catch(e){throw Xe(1,e),e}}withEnvironmentVariable(e,o){try{const t={};return t[e]=o,ye(Ne,{environmentVariables:t}),this}catch(e){throw Xe(1,e),e}}withEnvironmentVariables(e){try{return e&&"object"==typeof e||We(!1,"must be dictionary object"),ye(Ne,{environmentVariables:e}),this}catch(e){throw Xe(1,e),e}}withDiagnosticTracing(e){try{return"boolean"!=typeof e&&We(!1,"must be boolean"),ye(Ne,{diagnosticTracing:e}),this}catch(e){throw Xe(1,e),e}}withDebugging(e){try{return null!=e&&"number"==typeof e||We(!1,"must be number"),ye(Ne,{debugLevel:e}),this}catch(e){throw Xe(1,e),e}}withApplicationArguments(...e){try{return e&&Array.isArray(e)||We(!1,"must be array of strings"),ye(Ne,{applicationArguments:e}),this}catch(e){throw Xe(1,e),e}}withRuntimeOptions(e){try{return e&&Array.isArray(e)||We(!1,"must be array of strings"),Ne.runtimeOptions?Ne.runtimeOptions.push(...e):Ne.runtimeOptions=e,this}catch(e){throw Xe(1,e),e}}withMainAssembly(e){try{return ye(Ne,{mainAssemblyName:e}),this}catch(e){throw Xe(1,e),e}}withApplicationArgumentsFromQuery(){try{if(!globalThis.window)throw new Error("Missing window to the query parameters from");if(void 0===globalThis.URLSearchParams)throw new Error("URLSearchParams is supported");const e=new URLSearchParams(globalThis.window.location.search).getAll("arg");return this.withApplicationArguments(...e)}catch(e){throw Xe(1,e),e}}withApplicationEnvironment(e){try{return ye(Ne,{applicationEnvironment:e}),this}catch(e){throw Xe(1,e),e}}withApplicationCulture(e){try{return ye(Ne,{applicationCulture:e}),this}catch(e){throw Xe(1,e),e}}withResourceLoader(e){try{return ke.loadBootResource=e,this}catch(e){throw Xe(1,e),e}}async download(){try{await async function(){lo(ze),await Te(ze),ne(),D(),oe(),await ke.allDownloadsFinished.promise}()}catch(e){throw Xe(1,e),e}}async create(){try{return this.instance||(this.instance=await async function(){return await co(ze),Fe.api}()),this.instance}catch(e){throw Xe(1,e),e}}run(){return this.runMainAndExit()}async runMainAndExit(){try{return ze.config||We(!1,"Null moduleConfig.config"),this.instance||await this.create(),this.instance.runMainAndExit()}catch(e){throw Xe(1,e),e}}async runMain(){try{return ze.config||We(!1,"Null moduleConfig.config"),this.instance||await this.create(),this.instance.runMain()}catch(e){throw Xe(1,e),e}}},go=Xe,po=co;Se||"function"==typeof globalThis.URL||We(!1,"This browser/engine doesn't support URL API. Please use a modern version."),"function"!=typeof globalThis.BigInt64Array&&We(!1,"This browser/engine doesn't support BigInt64Array API. Please use a modern version. See also https://learn.microsoft.com/aspnet/core/blazor/supported-platforms"),globalThis.performance&&"function"==typeof globalThis.performance.now||We(!1,"This browser/engine doesn't support performance.now. Please use a modern version."),Se||globalThis.crypto&&"object"==typeof globalThis.crypto.subtle||We(!1,"This engine doesn't support crypto.subtle. Please use a modern version."),Se||globalThis.crypto&&"function"==typeof globalThis.crypto.getRandomValues||We(!1,"This engine doesn't support crypto.getRandomValues. Please use a modern version."),Re&&"function"!=typeof process.exit&&We(!1,"This engine doesn't support process.exit. Please use a modern version."),mo.withConfig(/*json-start*/{
  "mainAssemblyName": "Capybara",
  "resources": {
    "hash": "sha256-mAG3XRpmOmWR8yA5ugnj5e6FY88cxwYvZCrRdDp3Sxk=",
    "jsModuleNative": [
      {
        "name": "dotnet.native.ovxww6eqwr.js"
      }
    ],
    "jsModuleRuntime": [
      {
        "name": "dotnet.runtime.er77secmon.js"
      }
    ],
    "wasmNative": [
      {
        "name": "dotnet.native.5h6g41mv1j.wasm",
        "hash": "sha256-NzPxPWuongX1KQFigD7aR5hmDEhe7TMbMzhtLfdlwwE=",
        "cache": "force-cache"
      }
    ],
    "icu": [
      {
        "virtualPath": "icudt_CJK.dat",
        "name": "icudt_CJK.5lgyv9xn0b.dat",
        "hash": "sha256-eZuX0pntrUwNrAmFCMwpxJjFA3/Myi/rW2x9mEZ+Mbg=",
        "cache": "force-cache"
      },
      {
        "virtualPath": "icudt_EFIGS.dat",
        "name": "icudt_EFIGS.xyuimhy3ww.dat",
        "hash": "sha256-SQcxb+bdx2UXUCU9tFdOWCr4Ctk64xghCnr0JGLWWKQ=",
        "cache": "force-cache"
      },
      {
        "virtualPath": "icudt_no_CJK.dat",
        "name": "icudt_no_CJK.h0en30vv0c.dat",
        "hash": "sha256-T8YllylpxyWp9Aq4AiF+BMAxKXqYyzWB9RA5RqY19vs=",
        "cache": "force-cache"
      }
    ],
    "coreAssembly": [
      {
        "payloadSize": 253520,
        "virtualPath": "Blazor-ApexCharts.wasm",
        "name": "Blazor-ApexCharts.ckq5u7swmz.wasm",
        "hash": "sha256-RNDA24u9zwO9ojHhIVPMzcbBG+aORfJjT8zc114w+UE=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 8784,
        "virtualPath": "BlazorComponentUtilities.wasm",
        "name": "BlazorComponentUtilities.dbrpduglo0.wasm",
        "hash": "sha256-dwT94fmrmK3o/7lstmMdc9Rw8l9RJrWaLEvkAIPKd8U=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 19536,
        "virtualPath": "BlazorPro.Spinkit.wasm",
        "name": "BlazorPro.Spinkit.fe4nmv25xa.wasm",
        "hash": "sha256-+XdjDYGdcMLJAgtCRfsurR8sSrPscVvUKvbVPKyuR+o=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 2625616,
        "virtualPath": "BootstrapBlazor.wasm",
        "name": "BootstrapBlazor.6eme1efg6l.wasm",
        "hash": "sha256-Ig638YaURBWaWX06Qc6BqeONdRMVs4Njx6mxOxvuc8E=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 13904,
        "virtualPath": "BootstrapBlazor.Markdown.wasm",
        "name": "BootstrapBlazor.Markdown.eeftlvsgzf.wasm",
        "hash": "sha256-NsTRiKEirxNE7KnXIxNoNBRaYezlDsuA67X13v4qqgQ=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 128080,
        "virtualPath": "Heron.MudCalendar.wasm",
        "name": "Heron.MudCalendar.7ina9l2mrx.wasm",
        "hash": "sha256-ga0bkf0dY7GKo5XyDXf7PpTBgwsNDSQ0z3TDA0RthzA=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 15952,
        "virtualPath": "Microsoft.AspNetCore.Authorization.wasm",
        "name": "Microsoft.AspNetCore.Authorization.ohusv9h4oq.wasm",
        "hash": "sha256-pCN4NvFkap2wxRHNgcIieFqejWGrK3at9uOXApaQosg=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 315472,
        "virtualPath": "Microsoft.AspNetCore.Components.wasm",
        "name": "Microsoft.AspNetCore.Components.d2nl7j34fo.wasm",
        "hash": "sha256-+9Qt8V6yF2SbXA+WuJ2DUoN/NAz2Ip5B0drKliXIgd4=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 5712,
        "virtualPath": "Microsoft.AspNetCore.Components.Authorization.wasm",
        "name": "Microsoft.AspNetCore.Components.Authorization.0h3ee2mtc3.wasm",
        "hash": "sha256-7EApo4JL0ui5Xw5uwDxSpibK2+3TDmzUGfnlg5vHQwk=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 29264,
        "virtualPath": "Microsoft.AspNetCore.Components.Forms.wasm",
        "name": "Microsoft.AspNetCore.Components.Forms.h0afheoete.wasm",
        "hash": "sha256-cYmZ4OW2w/0fSa+Z8EM3ufpUzCR40NDbV3pfdei6nbE=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 138320,
        "virtualPath": "Microsoft.AspNetCore.Components.Web.wasm",
        "name": "Microsoft.AspNetCore.Components.Web.umh8f7kav4.wasm",
        "hash": "sha256-RrYb1JNqtpd+WZA6ixqGuL3xP3sdmvbDkuGHhLGrBTg=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 147536,
        "virtualPath": "Microsoft.AspNetCore.Components.WebAssembly.wasm",
        "name": "Microsoft.AspNetCore.Components.WebAssembly.q6dd7gkzk3.wasm",
        "hash": "sha256-AiuHVQjxejNE3cc9u7G9AWkk5WGH20gfJQtXBJygWTw=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 11344,
        "virtualPath": "Microsoft.AspNetCore.Connections.Abstractions.wasm",
        "name": "Microsoft.AspNetCore.Connections.Abstractions.gndcusf2xt.wasm",
        "hash": "sha256-5PHooeiY7CPxX6O6uciLKPITC4nTU87NMObESjNdNUQ=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 106576,
        "virtualPath": "Microsoft.AspNetCore.Http.Connections.Client.wasm",
        "name": "Microsoft.AspNetCore.Http.Connections.Client.hgvjn1a7px.wasm",
        "hash": "sha256-/17CdXo4nv3EwJ0k7g9P8L0+86nNl390/dD3//cmkLU=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 13392,
        "virtualPath": "Microsoft.AspNetCore.Http.Connections.Common.wasm",
        "name": "Microsoft.AspNetCore.Http.Connections.Common.1ke0waad8g.wasm",
        "hash": "sha256-T05pkeLcCxGgxAW8GB1u7SfP7VClTQdPZkHj3a5gShQ=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 5200,
        "virtualPath": "Microsoft.AspNetCore.Metadata.wasm",
        "name": "Microsoft.AspNetCore.Metadata.wnm9tj3mk8.wasm",
        "hash": "sha256-/POiDJg0U1YKfDX4s8VMKa0ChoqFvFUcC2a/6RqVK5c=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 8784,
        "virtualPath": "Microsoft.AspNetCore.SignalR.Client.wasm",
        "name": "Microsoft.AspNetCore.SignalR.Client.tr95rlq431.wasm",
        "hash": "sha256-RzDxixTnHliIn5bRSqDVUF0nGw9Y8+KHd9M4GgVm92s=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 163408,
        "virtualPath": "Microsoft.AspNetCore.SignalR.Client.Core.wasm",
        "name": "Microsoft.AspNetCore.SignalR.Client.Core.p8hl6shhv6.wasm",
        "hash": "sha256-iVBMkCJ3UvJ3iI1M+rCb/FwfjtSFVIs+je9/Tv4K64c=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 23632,
        "virtualPath": "Microsoft.AspNetCore.SignalR.Common.wasm",
        "name": "Microsoft.AspNetCore.SignalR.Common.n0nn9s2cxf.wasm",
        "hash": "sha256-uXLIwZ+ra2/En7rNypdstI9MmBZ4ybk+cIaz6qyYLkw=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 22608,
        "virtualPath": "Microsoft.AspNetCore.SignalR.Protocols.Json.wasm",
        "name": "Microsoft.AspNetCore.SignalR.Protocols.Json.5ao26j6jkq.wasm",
        "hash": "sha256-bfk6Ila+70Mm3qj+kTJ0fY9T6/cwrVAYkT2GVcnBoZM=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 28240,
        "virtualPath": "Microsoft.Extensions.Caching.Memory.wasm",
        "name": "Microsoft.Extensions.Caching.Memory.i3z408ujfo.wasm",
        "hash": "sha256-rkqKSmy6ZKog8Tbnkdjsnf4ko+JTsbF4wCq8DDAzA7E=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 15440,
        "virtualPath": "Microsoft.Extensions.Configuration.wasm",
        "name": "Microsoft.Extensions.Configuration.iki9rd0bpb.wasm",
        "hash": "sha256-QtUmepKINLp/B26uSGyewJY1nRwvp0bjND8ydK2JGKU=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 23632,
        "virtualPath": "Microsoft.Extensions.Configuration.Binder.wasm",
        "name": "Microsoft.Extensions.Configuration.Binder.3d0lhqjmhz.wasm",
        "hash": "sha256-F/6bMRU0C2ZczfPstB3bdnYItFIFaQ5PT7RYzXQ3XwU=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 12880,
        "virtualPath": "Microsoft.Extensions.Configuration.EnvironmentVariables.wasm",
        "name": "Microsoft.Extensions.Configuration.EnvironmentVariables.japa5cc5sp.wasm",
        "hash": "sha256-dYzMnMA4yGCHiNf3r6kJdRQY0TLGZCu6oVyeImAxY14=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 13904,
        "virtualPath": "Microsoft.Extensions.Configuration.FileExtensions.wasm",
        "name": "Microsoft.Extensions.Configuration.FileExtensions.645m1xyt5y.wasm",
        "hash": "sha256-ZuiiABW0tSAL0YLk/azexysF41pD4NSm40MvmZlnruQ=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 11856,
        "virtualPath": "Microsoft.Extensions.Configuration.Json.wasm",
        "name": "Microsoft.Extensions.Configuration.Json.lbgsdxzii6.wasm",
        "hash": "sha256-oUJKusssnPkHAM4gAORCfsZYJWdagW5QKwFDx1fsMHg=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 55376,
        "virtualPath": "Microsoft.Extensions.DependencyInjection.wasm",
        "name": "Microsoft.Extensions.DependencyInjection.ia7mzskjld.wasm",
        "hash": "sha256-asE/x1Zfh6AowTvd7lY9qb4Kc9QQPg692sOX6dvwnSA=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 14928,
        "virtualPath": "Microsoft.Extensions.Diagnostics.wasm",
        "name": "Microsoft.Extensions.Diagnostics.1qxcgg24mu.wasm",
        "hash": "sha256-uaXiGv0r40NFqoBTM67mayajoYo1JeoCOmX05yddbE4=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 10320,
        "virtualPath": "Microsoft.Extensions.Features.wasm",
        "name": "Microsoft.Extensions.Features.61bsu2zy1g.wasm",
        "hash": "sha256-2vzuYB5yq1VfQaOcnuzdINK8gbIqk1+osD1KJifbHr0=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 28752,
        "virtualPath": "Microsoft.Extensions.FileProviders.Physical.wasm",
        "name": "Microsoft.Extensions.FileProviders.Physical.1vkn02k5rm.wasm",
        "hash": "sha256-XZH9iyI4vqRPKuGUpDFHj5Itzsgu2wpZx1UjBz+aqL4=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 29776,
        "virtualPath": "Microsoft.Extensions.FileSystemGlobbing.wasm",
        "name": "Microsoft.Extensions.FileSystemGlobbing.v00vqr67yi.wasm",
        "hash": "sha256-ISiY7GnjMfXpkxxwxOQVodbUcrcQa1v+sJIBn4IRtAI=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 45648,
        "virtualPath": "Microsoft.Extensions.Http.wasm",
        "name": "Microsoft.Extensions.Http.67854yxoe3.wasm",
        "hash": "sha256-whQ1sYrLZu9KV+0Lg8ZJC3CVBnkIuecB24EI1e1GNoA=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 21072,
        "virtualPath": "Microsoft.Extensions.Localization.wasm",
        "name": "Microsoft.Extensions.Localization.7yzdk3jrj4.wasm",
        "hash": "sha256-P2dcgqvOxAhqFUCjrhT3goZ2aFi08xbFurqqx2dE8V4=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 7760,
        "virtualPath": "Microsoft.Extensions.Localization.Abstractions.wasm",
        "name": "Microsoft.Extensions.Localization.Abstractions.2290euq9zu.wasm",
        "hash": "sha256-2hM52l69SWYclNtGgAE/QoNLlRVEi2EcpzpdPqGVm9E=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 19536,
        "virtualPath": "Microsoft.Extensions.Logging.wasm",
        "name": "Microsoft.Extensions.Logging.fud0i2f92j.wasm",
        "hash": "sha256-FxATmdLfKH1zzYjvPtULlfgpWfm2upI0blrpzAhJSYs=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 6736,
        "virtualPath": "Microsoft.Extensions.Options.ConfigurationExtensions.wasm",
        "name": "Microsoft.Extensions.Options.ConfigurationExtensions.fcgvvrbig4.wasm",
        "hash": "sha256-f192VzIDHcdFy33R7sOX4QfV7eDFontaUHrkWkfuHK4=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 50768,
        "virtualPath": "Microsoft.JSInterop.wasm",
        "name": "Microsoft.JSInterop.o40mu3728w.wasm",
        "hash": "sha256-2Juxiu1sZsP7D8GG3ZrLU4xycJ4RqLldMfTmbyxkdks=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 11856,
        "virtualPath": "Microsoft.JSInterop.WebAssembly.wasm",
        "name": "Microsoft.JSInterop.WebAssembly.svhgp7nalm.wasm",
        "hash": "sha256-iOOcOkw+Ap05oWqQzyrzyGyUHs8TTAr8I5P/nItoF5Q=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 1164880,
        "virtualPath": "MudBlazor.wasm",
        "name": "MudBlazor.tf3mzy78cy.wasm",
        "hash": "sha256-6fVp+IzJzoxKwDebyhgA9vhJ4yfp1Wsd8UB9Tv8apLs=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 12368,
        "virtualPath": "ReactorBlazorQRCodeScanner.wasm",
        "name": "ReactorBlazorQRCodeScanner.trdre9i6j5.wasm",
        "hash": "sha256-h0/KeSxhceTJl6XHPJ96eN8XBAJanaW2+4Q4MjCs9A0=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 13392,
        "virtualPath": "Toolbelt.Blazor.PWA.Updater.wasm",
        "name": "Toolbelt.Blazor.PWA.Updater.hx4xrmsda8.wasm",
        "hash": "sha256-y1XhxS+7ZC6d40IYKmdF5mmNcmuFyZV1SPyCkf/6eOM=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 12368,
        "virtualPath": "Toolbelt.Blazor.PWA.Updater.Service.wasm",
        "name": "Toolbelt.Blazor.PWA.Updater.Service.mj46oxdcwh.wasm",
        "hash": "sha256-fpei06n9+viGlSD9L6/kvap6LTqZwU5em46MPwPJUWI=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 27728,
        "virtualPath": "Toolbelt.Blazor.SpeechSynthesis.wasm",
        "name": "Toolbelt.Blazor.SpeechSynthesis.p3wkq0oblg.wasm",
        "hash": "sha256-e4YbdpD3TkunPJH8BErAOkd6l7vFGKMxzUvWLz192L8=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 8784,
        "virtualPath": "Toolbelt.Web.CssClassInlineBuilder.wasm",
        "name": "Toolbelt.Web.CssClassInlineBuilder.c90pvhtocw.wasm",
        "hash": "sha256-kADYb+xOtoM2xlDifX/06PQvLV97Txx8TcjP3hccoSc=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 60496,
        "virtualPath": "ZXingBlazor.wasm",
        "name": "ZXingBlazor.ju1p8ltyk1.wasm",
        "hash": "sha256-ZV5ABt/VVXyqoy6oTb+odPfmLJv+Wdle8fyuzKaGmjM=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 226384,
        "virtualPath": "Microsoft.CSharp.wasm",
        "name": "Microsoft.CSharp.77smps33h1.wasm",
        "hash": "sha256-vS5ozLK/4+m5ifGh3tSg3W6q9WfA1kVbyt4LU2N3W3s=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 11856,
        "virtualPath": "Microsoft.Extensions.Caching.Abstractions.wasm",
        "name": "Microsoft.Extensions.Caching.Abstractions.megr2zk20r.wasm",
        "hash": "sha256-zvngeAkB65ki6xfKin3TAVvOEdHJ71Bj8lgEDnEvq2A=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 7760,
        "virtualPath": "Microsoft.Extensions.Configuration.Abstractions.wasm",
        "name": "Microsoft.Extensions.Configuration.Abstractions.rrv9tu72bi.wasm",
        "hash": "sha256-F25GOl4yPBk+Uf5rXx9ta0uriGOW7CS5HQDxm95Ahc8=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 30800,
        "virtualPath": "Microsoft.Extensions.DependencyInjection.Abstractions.wasm",
        "name": "Microsoft.Extensions.DependencyInjection.Abstractions.wexxzptmxl.wasm",
        "hash": "sha256-aH5GYPgl8b99MIDojL997de6U7u5rpkm1CmZjl/Akqk=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 8272,
        "virtualPath": "Microsoft.Extensions.Diagnostics.Abstractions.wasm",
        "name": "Microsoft.Extensions.Diagnostics.Abstractions.rsun85uoyf.wasm",
        "hash": "sha256-qxfbaNeb7ZkZrGHmzMtSCR1t/qK+UxYaDFh9ojQILGA=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 7760,
        "virtualPath": "Microsoft.Extensions.FileProviders.Abstractions.wasm",
        "name": "Microsoft.Extensions.FileProviders.Abstractions.ldrwzhv7wy.wasm",
        "hash": "sha256-ZxaUNvzOd5nGoPOH6cGK7pzq38vSyy5ezHuSTLDK9Ew=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 5200,
        "virtualPath": "Microsoft.Extensions.Hosting.Abstractions.wasm",
        "name": "Microsoft.Extensions.Hosting.Abstractions.f6dwizjluz.wasm",
        "hash": "sha256-tzgcC4bqfOw+S7DO8Ly5eLYIoJyU5XUjA93ddAzZ23A=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 32336,
        "virtualPath": "Microsoft.Extensions.Logging.Abstractions.wasm",
        "name": "Microsoft.Extensions.Logging.Abstractions.wgbpq7a0j6.wasm",
        "hash": "sha256-sIO3GALJh6aR1dYFgNuos1cXXIZ5tqs662LhoHrDyEE=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 27216,
        "virtualPath": "Microsoft.Extensions.Options.wasm",
        "name": "Microsoft.Extensions.Options.l1jyazci8j.wasm",
        "hash": "sha256-F3VJw5BCSjndPP0PcgqPL5L73XCwNleJWual7V7fLg0=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 23632,
        "virtualPath": "Microsoft.Extensions.Primitives.wasm",
        "name": "Microsoft.Extensions.Primitives.xs0ywff9hm.wasm",
        "hash": "sha256-kSTnsDeOQgYigouyROVgRNl/0Wpc2kr7n3wrPzeB/1M=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 12880,
        "virtualPath": "System.Collections.Concurrent.wasm",
        "name": "System.Collections.Concurrent.0gza8pqlx4.wasm",
        "hash": "sha256-8L3yuSPprN0QeT9Fjd3ZsD6PcM/GHEYjDWMcoA8Niwo=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 57424,
        "virtualPath": "System.Collections.Immutable.wasm",
        "name": "System.Collections.Immutable.1vqoogo7fw.wasm",
        "hash": "sha256-A8oAFp8Hjkik6XANbNufiJjVfc0zAmlBKo3a0M3sQ64=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 8272,
        "virtualPath": "System.Collections.NonGeneric.wasm",
        "name": "System.Collections.NonGeneric.hptkp1xo48.wasm",
        "hash": "sha256-m78KShMFwqL7PO2vLRrpPci2oknQ7nfhZ1zg7MpYLSA=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 13904,
        "virtualPath": "System.Collections.Specialized.wasm",
        "name": "System.Collections.Specialized.i7a3rrzjqg.wasm",
        "hash": "sha256-bo2dO8P1GqgY+kWdkFSjdS/+WNpQn8ms3lNJALm7UNU=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 35920,
        "virtualPath": "System.Collections.wasm",
        "name": "System.Collections.z8dml1jb0r.wasm",
        "hash": "sha256-k7VrpPp6UdEBveqCUpUmgNyzyGtBT9ws8fdXaZjRVV8=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 16976,
        "virtualPath": "System.ComponentModel.Annotations.wasm",
        "name": "System.ComponentModel.Annotations.txzl4d128u.wasm",
        "hash": "sha256-z+5D+FUlj6j249lIW3VyLgSQQhdMUkmfU9v5lqIskn4=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 12880,
        "virtualPath": "System.ComponentModel.Primitives.wasm",
        "name": "System.ComponentModel.Primitives.kr8rud3gy7.wasm",
        "hash": "sha256-IMdNClMQUABIesKHzNFDOnzxfr2NPfP+X7xnP4MEW7s=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 106064,
        "virtualPath": "System.ComponentModel.TypeConverter.wasm",
        "name": "System.ComponentModel.TypeConverter.kjs76kmpyu.wasm",
        "hash": "sha256-wD3SMDFrnbeQ8Sl3WdTP+dwzC8lmFEA6bRUTecutY5k=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 4688,
        "virtualPath": "System.ComponentModel.wasm",
        "name": "System.ComponentModel.61eo8296i1.wasm",
        "hash": "sha256-9kKpdbA3/SalWYkkw5jubd10tyP7rjk7BXpnZlpE5XM=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 14416,
        "virtualPath": "System.Console.wasm",
        "name": "System.Console.ftaznlkeaq.wasm",
        "hash": "sha256-fTPDwAucKyHghjtEwO6YQkxJsBVxVrKHEas570EUR0M=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 69200,
        "virtualPath": "System.Data.Common.wasm",
        "name": "System.Data.Common.e9ch386q6y.wasm",
        "hash": "sha256-UjuZ1Rb74IR+UXJMRbq3loQO99ibkqSw8FK6jvp4ITE=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 154704,
        "virtualPath": "System.Diagnostics.DiagnosticSource.wasm",
        "name": "System.Diagnostics.DiagnosticSource.fs3ffwkgxu.wasm",
        "hash": "sha256-7+/Jxhz8D3UHYcHi9dbHJ9Y4JsAlp/rUrbfM0+0fIOE=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 5200,
        "virtualPath": "System.Diagnostics.FileVersionInfo.wasm",
        "name": "System.Diagnostics.FileVersionInfo.koetdpropc.wasm",
        "hash": "sha256-lNABY+ELHPE33MIygNPcnf79TByFTIYawhSs/Zdlx0s=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 31824,
        "virtualPath": "System.IO.Compression.ZipFile.wasm",
        "name": "System.IO.Compression.ZipFile.spg5h1tpp5.wasm",
        "hash": "sha256-ILeXH6vvn8KFpSuV/72j/ed7986ibD2n//8aCrWhN6I=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 164944,
        "virtualPath": "System.IO.Compression.wasm",
        "name": "System.IO.Compression.6i20c6q83l.wasm",
        "hash": "sha256-rhDk+srx6Ulcce5/o01QBjQo26tHQgqv5XJZpOgivC8=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 7248,
        "virtualPath": "System.IO.FileSystem.Watcher.wasm",
        "name": "System.IO.FileSystem.Watcher.tj89oztw83.wasm",
        "hash": "sha256-ieeikqFTDIN8IzkXF4buHz64F5/bpI4ZQZI5/ARyuFY=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 31824,
        "virtualPath": "System.IO.Pipelines.wasm",
        "name": "System.IO.Pipelines.rmxay33gul.wasm",
        "hash": "sha256-Pbl9qgdnxcLMVaAsMjUzaGX79qAIXxCMl01Go899LhM=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 414800,
        "virtualPath": "System.Linq.Expressions.wasm",
        "name": "System.Linq.Expressions.gipyo2zafi.wasm",
        "hash": "sha256-WDpWxPRpr+zwmvDrHgssSTq1miX05bTkYSnBLM6l6x0=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 21584,
        "virtualPath": "System.Linq.Queryable.wasm",
        "name": "System.Linq.Queryable.41itws4fu1.wasm",
        "hash": "sha256-iBC3Pcrf6ABV5CvOzvgwnfu7/26GfTC+2K6XU4xiazg=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 172112,
        "virtualPath": "System.Linq.wasm",
        "name": "System.Linq.toqj1xxtla.wasm",
        "hash": "sha256-3SJCn8SW3NZZwQ4wsweCDd+OTTG1YJCLAj02ithlO8c=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 18512,
        "virtualPath": "System.Memory.wasm",
        "name": "System.Memory.c7o4x060r9.wasm",
        "hash": "sha256-iHTqvgwcaMlKT3/Sxqu0X6RHveXQspj+i4IjljJpSQs=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 21072,
        "virtualPath": "System.Net.Http.Json.wasm",
        "name": "System.Net.Http.Json.psqtqo9x1b.wasm",
        "hash": "sha256-F0lWE0PiIh7eQ5fR9tmDJ4wvr5z3URx7qcmfCqulREg=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 189008,
        "virtualPath": "System.Net.Http.wasm",
        "name": "System.Net.Http.r6rokkbhrl.wasm",
        "hash": "sha256-o/PdfKJvWfIipsCh42/N8di8tVCw13K0beFr4yxj5BY=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 8784,
        "virtualPath": "System.Net.Primitives.wasm",
        "name": "System.Net.Primitives.b7j5toprrh.wasm",
        "hash": "sha256-d91SOwlXKRcS+xO1PFH/iw+wgZdTyiLTNBWvp63IZ8A=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 5200,
        "virtualPath": "System.Net.Requests.wasm",
        "name": "System.Net.Requests.psxuxiieuq.wasm",
        "hash": "sha256-ZxAgDquPkhiPZtFVZUznzXoZbUo6w3v4PzdhM1OPG5c=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 5200,
        "virtualPath": "System.Net.Security.wasm",
        "name": "System.Net.Security.aof22f2l95.wasm",
        "hash": "sha256-JgblcDe5O2qk73CLuTNvR0zp8D54htHKnE/ZpHgsGAE=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 18000,
        "virtualPath": "System.Net.ServerSentEvents.wasm",
        "name": "System.Net.ServerSentEvents.v09rfpdp8x.wasm",
        "hash": "sha256-b+kByeh7ahZnK31EfHPhwy5b1Pg0HgnSevGn5w9mDVk=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 28752,
        "virtualPath": "System.Net.WebSockets.Client.wasm",
        "name": "System.Net.WebSockets.Client.wq0luvnmcy.wasm",
        "hash": "sha256-CKGRoA7cn8Q9efl6hD0SOqiZ8qUPcsbEbr0+5CEqFV0=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 13392,
        "virtualPath": "System.Net.WebSockets.wasm",
        "name": "System.Net.WebSockets.qh1jh5abxj.wasm",
        "hash": "sha256-siy5fRJ+MJrtjcyeWYlpwkq9u8cbdyz4/hKTPdvc8Qc=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 6224,
        "virtualPath": "System.ObjectModel.wasm",
        "name": "System.ObjectModel.q67vd0ten7.wasm",
        "hash": "sha256-IrPiiFsXxO1i7fsAEznVyoXA3C294HNUQS+MRk6dDz0=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 70224,
        "virtualPath": "System.Private.Uri.wasm",
        "name": "System.Private.Uri.tyr7urzj16.wasm",
        "hash": "sha256-q1yTgh7Dhiy+0G5nPXfN3LTuialzqHKFcuBdKGvZQUk=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 78416,
        "virtualPath": "System.Private.Xml.wasm",
        "name": "System.Private.Xml.w9d28q4pjl.wasm",
        "hash": "sha256-tN8acGIIp5dmUfeSosBoWlD1Ua5QkduKbvEt/YaPQRk=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 4688,
        "virtualPath": "System.Reflection.Emit.ILGeneration.wasm",
        "name": "System.Reflection.Emit.ILGeneration.avf0fs49hp.wasm",
        "hash": "sha256-Vi+sI49bypdn6YKS+isEneRpIXQysMshslHzH2zfG8E=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 5200,
        "virtualPath": "System.Reflection.Emit.wasm",
        "name": "System.Reflection.Emit.vf9mlsrsvo.wasm",
        "hash": "sha256-S67IX6NHjx4TLzDoycBS1VVIXuTc3uw8/HrpFbV5LUI=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 4688,
        "virtualPath": "System.Reflection.Primitives.wasm",
        "name": "System.Reflection.Primitives.iiex3vp0m5.wasm",
        "hash": "sha256-uhYR9VC3kxBJRPKVWkgtu6rBubvLkurNRGrksFjj2UA=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 45136,
        "virtualPath": "System.Runtime.InteropServices.JavaScript.wasm",
        "name": "System.Runtime.InteropServices.JavaScript.onx1davcng.wasm",
        "hash": "sha256-XBoCP4gMoNerbrs3wlK6Y0NaUCdrHTtTypMVUFmJR3s=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 4688,
        "virtualPath": "System.Runtime.InteropServices.wasm",
        "name": "System.Runtime.InteropServices.195i3y0x56.wasm",
        "hash": "sha256-FdZWl6KSPLRk1LuP64PH0EDE79WWONX3NrUEHqI4oJA=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 111696,
        "virtualPath": "System.Runtime.Numerics.wasm",
        "name": "System.Runtime.Numerics.cc9l6av2qd.wasm",
        "hash": "sha256-jMBwbXu0JMtC2tViGUN5k+0R9n31H3mIwnu6q9Mz7+8=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 5200,
        "virtualPath": "System.Runtime.Serialization.Primitives.wasm",
        "name": "System.Runtime.Serialization.Primitives.0fhve9wlg1.wasm",
        "hash": "sha256-7Dte/o+NA+Muhj2M7bbO0fVOw4cEibScKYHoem6B8Vw=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 11856,
        "virtualPath": "System.Runtime.wasm",
        "name": "System.Runtime.tmozjoxk3k.wasm",
        "hash": "sha256-dcrACbVEgp0L+m0mbfmc6l/PdXpqzhcMLvgvwyKmyjg=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 5200,
        "virtualPath": "System.Security.Claims.wasm",
        "name": "System.Security.Claims.6ng60i3wqy.wasm",
        "hash": "sha256-wlFbi2rMY80k9/ZvEAOQiKMAeDjnQMe8zyTJiwqzhFM=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 24144,
        "virtualPath": "System.Security.Cryptography.wasm",
        "name": "System.Security.Cryptography.ar4kkl4ven.wasm",
        "hash": "sha256-Fl3+t1xs53tZuoLnwTfGF0366FDM0DzH+hwnHNHC83E=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 35408,
        "virtualPath": "System.Text.Encodings.Web.wasm",
        "name": "System.Text.Encodings.Web.arvo4utdir.wasm",
        "hash": "sha256-On28cUbDKhaQnbLAkBRjCMx7XI9m+7gKCoM+Dlc61HM=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 477776,
        "virtualPath": "System.Text.Json.wasm",
        "name": "System.Text.Json.u2op7to85b.wasm",
        "hash": "sha256-JsHm/hk2CyYbxopBaga/opWt3Gv4mS/YDOmlDSQAmUI=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 253008,
        "virtualPath": "System.Text.RegularExpressions.wasm",
        "name": "System.Text.RegularExpressions.q3hujn2hc7.wasm",
        "hash": "sha256-FsHZDTCvuYYXX1IaScxQ7JYNkbRbcq5k7uMbXanxVwY=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 35408,
        "virtualPath": "System.Threading.Channels.wasm",
        "name": "System.Threading.Channels.wh7ikzunxh.wasm",
        "hash": "sha256-dJbCSAfDL4RYr1VjpeVWrmU9Tmsi/WYMO3DMW7Xdtjw=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 4688,
        "virtualPath": "System.Threading.Thread.wasm",
        "name": "System.Threading.Thread.o11q7ls4n2.wasm",
        "hash": "sha256-NN08ljp457f8KETOdAQOPwkPYL7EVivdOtkk4G9K8W0=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 4688,
        "virtualPath": "System.Threading.wasm",
        "name": "System.Threading.sp1hd0sjka.wasm",
        "hash": "sha256-8M/5PPMyFagRCcUnkbK8ItPjTWCuvkCvG0RY2toW+dA=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 9296,
        "virtualPath": "System.Web.HttpUtility.wasm",
        "name": "System.Web.HttpUtility.fc6wud1v23.wasm",
        "hash": "sha256-H+poPHRfuZQF1oT/LjTC80rvOKvSZvPbIpoN2ENgv00=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 4688,
        "virtualPath": "System.wasm",
        "name": "System.39daekcuv4.wasm",
        "hash": "sha256-acAtsL5QPwyqiXCwBuouC6GznfXzdKlfi7qBwOaZJyA=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 5200,
        "virtualPath": "netstandard.wasm",
        "name": "netstandard.bdv63pb9tx.wasm",
        "hash": "sha256-sURdz877Rj/KF+OFbX5BBwNn+5A61YvJliOg9EqmBTQ=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 2447440,
        "virtualPath": "System.Private.CoreLib.wasm",
        "name": "System.Private.CoreLib.fo9nmtmn3m.wasm",
        "hash": "sha256-vxrXLPQmVhBwskJDfFBmVZ6pWumBDAY1hLvKPUIAB6g=",
        "cache": "force-cache"
      },
      {
        "payloadSize": 382032,
        "virtualPath": "Capybara.wasm",
        "name": "Capybara.fc82jgm17h.wasm",
        "hash": "sha256-QZYIZ7so/eW1sMmuZdf/ExA46xwQdivYzva58BBikEc=",
        "cache": "force-cache"
      }
    ],
    "assembly": [],
    "satelliteResources": {
      "bg": [
        {
          "payloadSize": 4688,
          "virtualPath": "Heron.MudCalendar.resources.wasm",
          "name": "Heron.MudCalendar.resources.sw7szybjul.wasm",
          "hash": "sha256-9K3qqWzCzZ3iR8paGNCOLYPRCExbfRajpGzBxM1hz5k=",
          "cache": "force-cache"
        }
      ],
      "cs": [
        {
          "payloadSize": 4688,
          "virtualPath": "Heron.MudCalendar.resources.wasm",
          "name": "Heron.MudCalendar.resources.ixzc4awets.wasm",
          "hash": "sha256-GlOPYlVJuijOoAg3FEAziZgZRGW0U8UgofnKhh/Ubg4=",
          "cache": "force-cache"
        }
      ],
      "da": [
        {
          "payloadSize": 4688,
          "virtualPath": "Heron.MudCalendar.resources.wasm",
          "name": "Heron.MudCalendar.resources.54qeg8zfqd.wasm",
          "hash": "sha256-S2QjAU2Kzgyxvon9ZyQOx7q+R5jniF0HPPcUXWH87tQ=",
          "cache": "force-cache"
        }
      ],
      "de": [
        {
          "payloadSize": 4688,
          "virtualPath": "Heron.MudCalendar.resources.wasm",
          "name": "Heron.MudCalendar.resources.77px4sfrgq.wasm",
          "hash": "sha256-Ld68/BDHhc/QnPCduJm/sKb14nsVJWkgRrU5KXbV4qI=",
          "cache": "force-cache"
        }
      ],
      "el": [
        {
          "payloadSize": 4688,
          "virtualPath": "Heron.MudCalendar.resources.wasm",
          "name": "Heron.MudCalendar.resources.1x3posxrsr.wasm",
          "hash": "sha256-Fbh8PFPkNV0HQq2Q3VNeLDK1Tipry3gm2rn87n29q48=",
          "cache": "force-cache"
        }
      ],
      "es": [
        {
          "payloadSize": 4176,
          "virtualPath": "Heron.MudCalendar.resources.wasm",
          "name": "Heron.MudCalendar.resources.k08mb6rdfs.wasm",
          "hash": "sha256-7HrHrvDhHHzNGUEBtxU5r/CTdH50/zUxalFlXWv4Ozg=",
          "cache": "force-cache"
        }
      ],
      "et": [
        {
          "payloadSize": 4688,
          "virtualPath": "Heron.MudCalendar.resources.wasm",
          "name": "Heron.MudCalendar.resources.0yuz6y7gvn.wasm",
          "hash": "sha256-mHraBzhvIbepwolw7L+E7Xo39RbJZePd3BxFFmD8UmI=",
          "cache": "force-cache"
        }
      ],
      "fa": [
        {
          "payloadSize": 4688,
          "virtualPath": "Heron.MudCalendar.resources.wasm",
          "name": "Heron.MudCalendar.resources.e0s1qfqrqr.wasm",
          "hash": "sha256-8mW2gHloTpj3Poj/G3LZpWak4MyoAfF9Q1f9XAzxrYc=",
          "cache": "force-cache"
        }
      ],
      "fi": [
        {
          "payloadSize": 4688,
          "virtualPath": "Heron.MudCalendar.resources.wasm",
          "name": "Heron.MudCalendar.resources.pgh62f4rcc.wasm",
          "hash": "sha256-F4QfGOXzl2T2Tsb8p/Rnc5qNCOtf7zrCEHcrGcUCeEs=",
          "cache": "force-cache"
        }
      ],
      "fr": [
        {
          "payloadSize": 4688,
          "virtualPath": "Heron.MudCalendar.resources.wasm",
          "name": "Heron.MudCalendar.resources.sh3agnuzte.wasm",
          "hash": "sha256-MJzx6pB8X954C2Ty7MrMP2VcS7Al+0NH9MPE6mdp+cQ=",
          "cache": "force-cache"
        }
      ],
      "hr": [
        {
          "payloadSize": 4688,
          "virtualPath": "Heron.MudCalendar.resources.wasm",
          "name": "Heron.MudCalendar.resources.pkm82sfku0.wasm",
          "hash": "sha256-t7mv0il5NeTiopaACc7667BdaInbceMAWdj7KwqGmjg=",
          "cache": "force-cache"
        }
      ],
      "hu": [
        {
          "payloadSize": 4688,
          "virtualPath": "Heron.MudCalendar.resources.wasm",
          "name": "Heron.MudCalendar.resources.i2v2whaphp.wasm",
          "hash": "sha256-yu1qgc9aEdlMPP+tMNUa1QmO4rWkJuNO5zaPQ48cYlY=",
          "cache": "force-cache"
        }
      ],
      "id": [
        {
          "payloadSize": 4688,
          "virtualPath": "Heron.MudCalendar.resources.wasm",
          "name": "Heron.MudCalendar.resources.x0mg4zvhqq.wasm",
          "hash": "sha256-gfOtNj8ONT4HnsrWYiULhTXv7ADn5dI/CDbPC/Dny9Q=",
          "cache": "force-cache"
        }
      ],
      "it": [
        {
          "payloadSize": 4688,
          "virtualPath": "Heron.MudCalendar.resources.wasm",
          "name": "Heron.MudCalendar.resources.smp0quja2u.wasm",
          "hash": "sha256-PDzPby+o1sim4RsjjPEp/pacWVldy+ISHlVNUQqiI1E=",
          "cache": "force-cache"
        }
      ],
      "ja": [
        {
          "payloadSize": 4688,
          "virtualPath": "Heron.MudCalendar.resources.wasm",
          "name": "Heron.MudCalendar.resources.pmh41gjc4s.wasm",
          "hash": "sha256-QUO0llA2BcM5IsbGy5N6kK4F5BAfx5w5rx4qPcC8q/k=",
          "cache": "force-cache"
        }
      ],
      "ko": [
        {
          "payloadSize": 4688,
          "virtualPath": "Heron.MudCalendar.resources.wasm",
          "name": "Heron.MudCalendar.resources.rz3mldkhmu.wasm",
          "hash": "sha256-STnOU4uFH9rnHBGZlEzhyYFCK56YpSSUz330fR7X3dg=",
          "cache": "force-cache"
        }
      ],
      "lt": [
        {
          "payloadSize": 4688,
          "virtualPath": "Heron.MudCalendar.resources.wasm",
          "name": "Heron.MudCalendar.resources.4uy21bwjvz.wasm",
          "hash": "sha256-3Ims9JGrzBtDgXGbIJ2FCzHrGG68cr5RsZBiV3tTuH8=",
          "cache": "force-cache"
        }
      ],
      "lv": [
        {
          "payloadSize": 4688,
          "virtualPath": "Heron.MudCalendar.resources.wasm",
          "name": "Heron.MudCalendar.resources.lz519wr52d.wasm",
          "hash": "sha256-ke2/3zPnIN84GWKCGXWse3ONQgWn1fkS3lZ4CSsqig0=",
          "cache": "force-cache"
        }
      ],
      "nb": [
        {
          "payloadSize": 4176,
          "virtualPath": "Heron.MudCalendar.resources.wasm",
          "name": "Heron.MudCalendar.resources.twrtwwbv6h.wasm",
          "hash": "sha256-jUJ3TwboBw9duDR8T9XDQuC/1CNe4EfNsNSjBfUdGDw=",
          "cache": "force-cache"
        }
      ],
      "nl": [
        {
          "payloadSize": 4176,
          "virtualPath": "Heron.MudCalendar.resources.wasm",
          "name": "Heron.MudCalendar.resources.ji5al3s5j3.wasm",
          "hash": "sha256-a1vNPoiKyZsrV+Bnh5MxM68kXlYzFB5zjqnmpb8p9zo=",
          "cache": "force-cache"
        }
      ],
      "pl": [
        {
          "payloadSize": 4688,
          "virtualPath": "Heron.MudCalendar.resources.wasm",
          "name": "Heron.MudCalendar.resources.6pmly1jnao.wasm",
          "hash": "sha256-1qMO2A9T8tHb+5n/jLrR6Gl3dCHcijYUhwJtj8XkoM0=",
          "cache": "force-cache"
        }
      ],
      "pt": [
        {
          "payloadSize": 4688,
          "virtualPath": "Heron.MudCalendar.resources.wasm",
          "name": "Heron.MudCalendar.resources.xo8a4tz2pe.wasm",
          "hash": "sha256-f+1wLL6s14SGvkOs/x1bUMDkGjnrHVRmhuHnvGAsvyI=",
          "cache": "force-cache"
        }
      ],
      "ro": [
        {
          "payloadSize": 4688,
          "virtualPath": "Heron.MudCalendar.resources.wasm",
          "name": "Heron.MudCalendar.resources.0rm9ins0n9.wasm",
          "hash": "sha256-lFZmzxI+ypL1tT3sOCbJZLg8CfIuVEMlQZA3mjjD9ZU=",
          "cache": "force-cache"
        }
      ],
      "ru": [
        {
          "payloadSize": 4688,
          "virtualPath": "Heron.MudCalendar.resources.wasm",
          "name": "Heron.MudCalendar.resources.q0un3k8f8q.wasm",
          "hash": "sha256-uupws6b38XsFXxRP/K5jwxK9uVLPqYlh+vTUkcXbgEc=",
          "cache": "force-cache"
        }
      ],
      "sk": [
        {
          "payloadSize": 4688,
          "virtualPath": "Heron.MudCalendar.resources.wasm",
          "name": "Heron.MudCalendar.resources.ciq9s5aquy.wasm",
          "hash": "sha256-jCEns8wYUy+5ERIWPA+6IQS+TJs+2rKSktS3e7Uj6M0=",
          "cache": "force-cache"
        }
      ],
      "sl": [
        {
          "payloadSize": 4688,
          "virtualPath": "Heron.MudCalendar.resources.wasm",
          "name": "Heron.MudCalendar.resources.xutxr2a4gm.wasm",
          "hash": "sha256-afj4o3MSoaEs8X7HG74/Rtoe9nk4N7710EWpqoZ58sQ=",
          "cache": "force-cache"
        }
      ],
      "sv": [
        {
          "payloadSize": 4688,
          "virtualPath": "Heron.MudCalendar.resources.wasm",
          "name": "Heron.MudCalendar.resources.07dkklxgr5.wasm",
          "hash": "sha256-zJcybqnAuYJm215FdR4LEPFxSfaQOEyrknSujw/FRjo=",
          "cache": "force-cache"
        }
      ],
      "tr": [
        {
          "payloadSize": 4688,
          "virtualPath": "Heron.MudCalendar.resources.wasm",
          "name": "Heron.MudCalendar.resources.ttp6f5gd90.wasm",
          "hash": "sha256-v1TyJ3BzC4/H1xhpE6Qk53yt3hLIJYU//7Og1SoCJK4=",
          "cache": "force-cache"
        }
      ],
      "uk": [
        {
          "payloadSize": 4688,
          "virtualPath": "Heron.MudCalendar.resources.wasm",
          "name": "Heron.MudCalendar.resources.bmc4anwnw4.wasm",
          "hash": "sha256-HSHeoFwLQ9275GLbOoEXkyi2jC5XKpfxJTut2GYpVfk=",
          "cache": "force-cache"
        }
      ],
      "zh": [
        {
          "payloadSize": 4688,
          "virtualPath": "Heron.MudCalendar.resources.wasm",
          "name": "Heron.MudCalendar.resources.5hol200hsb.wasm",
          "hash": "sha256-KfHcHsAzeio+DBG6lWSce6O9gJXD/cSoAjrnIeUTT6Y=",
          "cache": "force-cache"
        }
      ]
    },
    "libraryInitializers": [
      {
        "name": "_content/ReactorBlazorQRCodeScanner/ReactorBlazorQRCodeScanner.0vos51tt9n.lib.module.js"
      }
    ],
    "modulesAfterConfigLoaded": [
      {
        "name": "../_content/ReactorBlazorQRCodeScanner/ReactorBlazorQRCodeScanner.0vos51tt9n.lib.module.js"
      }
    ]
  },
  "debugLevel": 0,
  "appsettings": [
    "../appsettings.json"
  ],
  "globalizationMode": "sharded",
  "extensions": {
    "blazor": {}
  },
  "runtimeConfig": {
    "runtimeOptions": {
      "configProperties": {
        "Microsoft.AspNetCore.Components.Routing.RegexConstraintSupport": false,
        "Toolbelt.Blazor.SpeechSynthesis.OptimizeForWasm": true,
        "Toolbelt.Blazor.SpeechSynthesis.JavaScriptCacheBusting": true,
        "Microsoft.Extensions.DependencyInjection.VerifyOpenGenericServiceTrimmability": true,
        "System.ComponentModel.DefaultValueAttribute.IsSupported": false,
        "System.ComponentModel.Design.IDesignerHost.IsSupported": false,
        "System.ComponentModel.TypeConverter.EnableUnsafeBinaryFormatterInDesigntimeLicenseContextSerialization": false,
        "System.ComponentModel.TypeDescriptor.IsComObjectDescriptorSupported": false,
        "System.Data.DataSet.XmlSerializationIsSupported": false,
        "System.Diagnostics.Debugger.IsSupported": false,
        "System.Diagnostics.Metrics.Meter.IsSupported": true,
        "System.Diagnostics.Tracing.EventSource.IsSupported": true,
        "System.GC.Server": true,
        "System.Globalization.Invariant": false,
        "System.TimeZoneInfo.Invariant": false,
        "System.Linq.Enumerable.IsSizeOptimized": true,
        "System.Net.Http.EnableActivityPropagation": true,
        "System.Net.Http.WasmEnableStreamingResponse": true,
        "System.Net.SocketsHttpHandler.Http3Support": false,
        "System.Reflection.Metadata.MetadataUpdater.IsSupported": false,
        "System.Resources.ResourceManager.AllowCustomResourceTypes": false,
        "System.Resources.UseSystemResourceKeys": true,
        "System.Runtime.CompilerServices.RuntimeFeature.IsDynamicCodeSupported": true,
        "System.Runtime.InteropServices.BuiltInComInterop.IsSupported": false,
        "System.Runtime.InteropServices.EnableConsumingManagedCodeFromNativeHosting": false,
        "System.Runtime.InteropServices.EnableCppCLIHostActivation": false,
        "System.Runtime.InteropServices.Marshalling.EnableGeneratedComInterfaceComImportInterop": false,
        "System.Runtime.Serialization.EnableUnsafeBinaryFormatterSerialization": false,
        "System.StartupHookProvider.IsSupported": false,
        "System.Text.Encoding.EnableUnsafeUTF7Encoding": false,
        "System.Text.Json.JsonSerializer.IsReflectionEnabledByDefault": true,
        "System.Threading.Thread.EnableAutoreleasePool": false,
        "Microsoft.AspNetCore.Components.Endpoints.NavigationManager.DisableThrowNavigationException": false,
        "System.Diagnostics.StackTrace.IsLineNumberSupported": false,
        "System.Runtime.CompilerServices.RuntimeFeature.IsMultithreadingSupported": false
      }
    }
  }
}/*json-end*/);export{po as default,mo as dotnet,go as exit};
