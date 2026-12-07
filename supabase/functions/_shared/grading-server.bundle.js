var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/.pnpm/escape-latex@1.2.0/node_modules/escape-latex/dist/index.js
var require_dist = __commonJS({
  "node_modules/.pnpm/escape-latex@1.2.0/node_modules/escape-latex/dist/index.js"(exports, module) {
    "use strict";
    var _extends2 = Object.assign || function(target) {
      for (var i = 1; i < arguments.length; i++) {
        var source = arguments[i];
        for (var key in source) {
          if (Object.prototype.hasOwnProperty.call(source, key)) {
            target[key] = source[key];
          }
        }
      }
      return target;
    };
    var defaultEscapes = {
      "{": "\\{",
      "}": "\\}",
      "\\": "\\textbackslash{}",
      "#": "\\#",
      $: "\\$",
      "%": "\\%",
      "&": "\\&",
      "^": "\\textasciicircum{}",
      _: "\\_",
      "~": "\\textasciitilde{}"
    };
    var formatEscapes = {
      "\u2013": "\\--",
      "\u2014": "\\---",
      " ": "~",
      "	": "\\qquad{}",
      "\r\n": "\\newline{}",
      "\n": "\\newline{}"
    };
    var defaultEscapeMapFn = function defaultEscapeMapFn2(defaultEscapes2, formatEscapes2) {
      return _extends2({}, defaultEscapes2, formatEscapes2);
    };
    module.exports = function(str) {
      var _ref = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {}, _ref$preserveFormatti = _ref.preserveFormatting, preserveFormatting = _ref$preserveFormatti === void 0 ? false : _ref$preserveFormatti, _ref$escapeMapFn = _ref.escapeMapFn, escapeMapFn = _ref$escapeMapFn === void 0 ? defaultEscapeMapFn : _ref$escapeMapFn;
      var runningStr = String(str);
      var result = "";
      var escapes = escapeMapFn(_extends2({}, defaultEscapes), preserveFormatting ? _extends2({}, formatEscapes) : {});
      var escapeKeys = Object.keys(escapes);
      var _loop = function _loop2() {
        var specialCharFound = false;
        escapeKeys.forEach(function(key, index) {
          if (specialCharFound) {
            return;
          }
          if (runningStr.length >= key.length && runningStr.slice(0, key.length) === key) {
            result += escapes[escapeKeys[index]];
            runningStr = runningStr.slice(key.length, runningStr.length);
            specialCharFound = true;
          }
        });
        if (!specialCharFound) {
          result += runningStr.slice(0, 1);
          runningStr = runningStr.slice(1, runningStr.length);
        }
      };
      while (runningStr) {
        _loop();
      }
      return result;
    };
  }
});

// node_modules/.pnpm/tiny-emitter@2.1.0/node_modules/tiny-emitter/index.js
var require_tiny_emitter = __commonJS({
  "node_modules/.pnpm/tiny-emitter@2.1.0/node_modules/tiny-emitter/index.js"(exports, module) {
    function E() {
    }
    E.prototype = {
      on: function(name25, callback, ctx) {
        var e = this.e || (this.e = {});
        (e[name25] || (e[name25] = [])).push({
          fn: callback,
          ctx
        });
        return this;
      },
      once: function(name25, callback, ctx) {
        var self = this;
        function listener() {
          self.off(name25, listener);
          callback.apply(ctx, arguments);
        }
        ;
        listener._ = callback;
        return this.on(name25, listener, ctx);
      },
      emit: function(name25) {
        var data = [].slice.call(arguments, 1);
        var evtArr = ((this.e || (this.e = {}))[name25] || []).slice();
        var i = 0;
        var len = evtArr.length;
        for (i; i < len; i++) {
          evtArr[i].fn.apply(evtArr[i].ctx, data);
        }
        return this;
      },
      off: function(name25, callback) {
        var e = this.e || (this.e = {});
        var evts = e[name25];
        var liveEvents = [];
        if (evts && callback) {
          for (var i = 0, len = evts.length; i < len; i++) {
            if (evts[i].fn !== callback && evts[i].fn._ !== callback)
              liveEvents.push(evts[i]);
          }
        }
        liveEvents.length ? e[name25] = liveEvents : delete e[name25];
        return this;
      }
    };
    module.exports = E;
    module.exports.TinyEmitter = E;
  }
});

// node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/util.js
function getEnumValues(entries) {
  const numericValues = Object.values(entries).filter((v) => typeof v === "number");
  const values = Object.entries(entries).filter(([k, _]) => numericValues.indexOf(+k) === -1).map(([_, v]) => v);
  return values;
}
function joinValues(array2, separator = "|") {
  return array2.map((val) => stringifyPrimitive(val)).join(separator);
}
function jsonStringifyReplacer(_, value) {
  if (typeof value === "bigint")
    return value.toString();
  return value;
}
var Cached = class {
  constructor(getter) {
    this._getter = getter;
    this._value = void 0;
  }
  get value() {
    const getter = this._getter;
    if (getter !== void 0) {
      this._value = getter();
      this._getter = void 0;
    }
    return this._value;
  }
};
function cached(getter) {
  return new Cached(getter);
}
function nullish(input) {
  return input === null || input === void 0;
}
function cleanRegex(source) {
  const start = source.startsWith("^") ? 1 : 0;
  const end = source.endsWith("$") ? source.length - 1 : source.length;
  return source.slice(start, end);
}
var EVALUATING = /* @__PURE__ */ Symbol("evaluating");
function defineLazy(object2, key, getter) {
  let value = void 0;
  Object.defineProperty(object2, key, {
    get() {
      if (value === EVALUATING) {
        return void 0;
      }
      if (value === void 0) {
        value = EVALUATING;
        value = getter();
      }
      return value;
    },
    set(v) {
      Object.defineProperty(object2, key, {
        value: v
        // configurable: true,
      });
    },
    configurable: true
  });
}
function assignProp(target, prop, value) {
  Object.defineProperty(target, prop, {
    value,
    writable: true,
    enumerable: true,
    configurable: true
  });
}
function rawShape(def) {
  const desc = Object.getOwnPropertyDescriptor(def, "shape");
  return desc?.get ? desc.get.raw : desc?.value;
}
function sourceShape(schema) {
  return rawShape(schema._zod.def) ?? schema._zod.def.shape;
}
function deferProp(target, key, getter) {
  Object.defineProperty(target, key, {
    get() {
      const value = getter();
      assignProp(this, key, value);
      return value;
    },
    enumerable: true,
    configurable: true
  });
}
function putProp(target, key, value) {
  if (key in target)
    assignProp(target, key, value);
  else
    target[key] = value;
}
function mirrorShape(target, source, keys, wrap) {
  const raw = sourceShape(source);
  for (const key of keys) {
    const desc = Object.getOwnPropertyDescriptor(raw, key);
    if (!desc.enumerable)
      continue;
    if (desc.get) {
      deferProp(target, key, () => {
        const value = source._zod.def.shape[key];
        return wrap ? wrap(value, key) : value;
      });
    } else
      putProp(target, key, wrap ? wrap(desc.value, key) : desc.value);
  }
}
function mirrorProps(target, source) {
  for (const key of Reflect.ownKeys(source)) {
    const desc = Object.getOwnPropertyDescriptor(source, key);
    if (!desc.enumerable)
      continue;
    if (desc.get)
      deferProp(target, key, () => source[key]);
    else
      putProp(target, key, desc.value);
  }
}
function mergeDefs(...defs) {
  const mergedDescriptors = {};
  for (const def of defs) {
    const descriptors = Object.getOwnPropertyDescriptors(def);
    Object.assign(mergedDescriptors, descriptors);
  }
  return Object.defineProperties({}, mergedDescriptors);
}
var captureStackTrace = "captureStackTrace" in Error ? Error.captureStackTrace : (..._args) => {
};
function isObject(data) {
  return typeof data === "object" && data !== null && !Array.isArray(data);
}
function isPlainObject(o) {
  if (isObject(o) === false)
    return false;
  const ctor = o.constructor;
  if (ctor === void 0)
    return true;
  if (typeof ctor !== "function")
    return true;
  const prot = ctor.prototype;
  if (isObject(prot) === false)
    return false;
  if (Object.prototype.hasOwnProperty.call(prot, "isPrototypeOf") === false) {
    return false;
  }
  return true;
}
function shallowClone(o) {
  if (isPlainObject(o))
    return { ...o };
  if (Array.isArray(o))
    return [...o];
  if (o instanceof Map)
    return new Map(o);
  if (o instanceof Set)
    return new Set(o);
  return o;
}
var propertyKeyTypes = /* @__PURE__ */ new Set(["string", "number", "symbol"]);
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function clone(inst, def, params) {
  const cl = new inst._zod.constr(def ?? inst._zod.def);
  if (!def || params?.parent)
    cl._zod.parent = inst;
  return cl;
}
function normalizeParams(_params) {
  const params = _params;
  if (!params)
    return {};
  if (typeof params === "string")
    return { error: () => params };
  if (params?.message !== void 0) {
    if (params?.error !== void 0)
      throw new Error("Cannot specify both `message` and `error` params");
    params.error = params.message;
  }
  delete params.message;
  if (typeof params.error === "string")
    return { ...params, error: () => params.error };
  return params;
}
function stringifyPrimitive(value) {
  if (typeof value === "bigint")
    return value.toString() + "n";
  if (typeof value === "string")
    return `"${value}"`;
  return `${value}`;
}
function optionalKeys(shape) {
  return Object.keys(shape).filter((k) => {
    return shape[k]._zod.optin !== void 0 && shape[k]._zod.optout === "optional";
  });
}
var NUMBER_FORMAT_RANGES = /* @__PURE__ */ (() => ({
  safeint: [Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER],
  int32: [-2147483648, 2147483647],
  uint32: [0, 4294967295],
  float32: [-34028234663852886e22, 34028234663852886e22],
  float64: [-Number.MAX_VALUE, Number.MAX_VALUE]
}))();
function extend(schema, shape) {
  if (!isPlainObject(shape)) {
    throw new Error("Invalid input to extend: expected a plain object");
  }
  const checks = schema._zod.def.checks;
  const hasChecks = checks && checks.length > 0;
  if (hasChecks) {
    const existingShape = sourceShape(schema);
    for (const key of Reflect.ownKeys(shape)) {
      if (Object.getOwnPropertyDescriptor(existingShape, key) !== void 0) {
        throw new Error("Cannot overwrite keys on object schemas containing refinements. Use `.safeExtend()` instead.");
      }
    }
  }
  return clone(schema, mergeDefs(schema._zod.def, { shape: extended(schema, shape) }));
}
function extended(schema, shape) {
  const newShape = {};
  mirrorShape(newShape, schema, Reflect.ownKeys(sourceShape(schema)));
  mirrorProps(newShape, shape);
  return newShape;
}
function aborted(x, startIndex = 0) {
  if (x.aborted === true)
    return true;
  for (let i = startIndex; i < x.issues.length; i++) {
    if (x.issues[i]?.continue !== true) {
      return true;
    }
  }
  return false;
}
function explicitlyAborted(x, startIndex = 0) {
  if (x.aborted === true)
    return true;
  for (let i = startIndex; i < x.issues.length; i++) {
    if (x.issues[i]?.continue === false) {
      return true;
    }
  }
  return false;
}
function prefixIssues(path, issues) {
  return issues.map((iss) => {
    var _a2;
    (_a2 = iss).path ?? (_a2.path = []);
    iss.path.unshift(path);
    return iss;
  });
}
function unwrapMessage(message) {
  return typeof message === "string" ? message : message?.message;
}
function sizeCaps(defChecks) {
  const caps = [];
  for (const ch of defChecks ?? []) {
    const d = ch._zod.def;
    if (!/_(length|size)$|_equals$/.test(d.check))
      break;
    const max = d.maximum ?? d.length ?? d.size;
    if (max >= 0)
      caps.push([max, ch]);
  }
  return caps;
}
function attachSchema(issues, start, inst) {
  var _a2;
  for (let i = start; i < issues.length; i++) {
    (_a2 = issues[i]).schema ?? (_a2.schema = inst);
  }
}
function finalizeIssue(iss, ctx, config2) {
  var _a2;
  const traits = iss.inst?._zod?.traits;
  if (traits?.has("$ZodType")) {
    if (traits.has("$ZodCheck"))
      (_a2 = iss).schema ?? (_a2.schema = iss.inst);
    else
      iss.schema = iss.inst;
  }
  const schemaError = iss.schema !== iss.inst ? iss.schema?._zod.def?.error : void 0;
  const message = iss.message ? iss.message : unwrapMessage(iss.inst?._zod.def?.error?.(iss)) ?? unwrapMessage(schemaError?.(iss)) ?? unwrapMessage(ctx?.error?.(iss)) ?? unwrapMessage(config2.customError?.(iss)) ?? unwrapMessage(config2.localeError?.(iss)) ?? "Invalid input";
  const full = {};
  for (const k of Object.keys(iss)) {
    if (k === "inst" || k === "schema" || k === "continue" || k === "input" || k === "__proto__")
      continue;
    full[k] = iss[k];
  }
  full.path ?? (full.path = []);
  full.message = message;
  if (ctx?.reportInput) {
    full.input = iss.input;
  }
  return full;
}
var highSurrogate = /[\uD800-\uDBFF]/;
function codePointLength(str) {
  const units = str.length;
  if (!highSurrogate.test(str))
    return units;
  let count = units;
  for (let i = 0; i < units - 1; i++) {
    if ((str.charCodeAt(i) & 64512) === 55296 && (str.charCodeAt(i + 1) & 64512) === 56320) {
      count--;
      i++;
    }
  }
  return count;
}
function getLengthableOrigin(input) {
  if (Array.isArray(input))
    return "array";
  if (typeof input === "string")
    return "string";
  return "unknown";
}
function parsedType(data) {
  const t = typeof data;
  switch (t) {
    case "number": {
      return Number.isNaN(data) ? "nan" : "number";
    }
    case "object": {
      if (data === null) {
        return "null";
      }
      if (Array.isArray(data)) {
        return "array";
      }
      const obj = data;
      if (obj && Object.getPrototypeOf(obj) !== Object.prototype && "constructor" in obj && obj.constructor) {
        return obj.constructor.name;
      }
    }
  }
  return t;
}
function issue(...args) {
  const [iss, input, inst] = args;
  if (typeof iss === "string") {
    return {
      message: iss,
      code: "custom",
      input,
      inst
    };
  }
  return { ...iss };
}
function members(proto, table) {
  for (const key in table) {
    const desc = Object.getOwnPropertyDescriptor(table, key);
    if (desc.get)
      Object.defineProperty(proto, key, { ...desc, enumerable: false });
    else
      defineBound(proto, key, desc.value);
  }
}
function own(inst, key, value, enumerable = true) {
  Object.defineProperty(inst, key, { configurable: true, writable: true, enumerable, value });
  return value;
}
function hide(inst, key, value) {
  return own(inst, key, value, false);
}
function defineBound(proto, key, fn) {
  Object.defineProperty(proto, key, {
    configurable: true,
    get() {
      return this == null ? fn : own(this, key, fn.bind(this));
    },
    set(value) {
      own(this, key, value);
    }
  });
}
function claim(inst, sentinel) {
  const proto = Object.getPrototypeOf(inst);
  return sentinel in proto ? void 0 : proto;
}
var installing;
var broke = false;
var breaker = {
  configurable: true,
  get() {
    broke = true;
    return void 0;
  }
};
function defineLazyInternal(inst, key, compute) {
  const proto = Object.getPrototypeOf(inst._zod);
  if (key in proto && installing !== inst._zod) {
    installing = void 0;
    return;
  }
  installing = inst._zod;
  Object.defineProperty(proto, key, {
    configurable: true,
    get() {
      Object.defineProperty(this, key, breaker);
      const outer = broke;
      broke = false;
      try {
        const value = compute(this);
        if (broke)
          delete this[key];
        else
          Object.defineProperty(this, key, { configurable: true, writable: true, value });
        broke = broke || outer;
        return value;
      } catch (err) {
        delete this[key];
        broke = broke || outer;
        throw err;
      }
    },
    set(value) {
      Object.defineProperty(this, key, { configurable: true, writable: true, value });
    }
  });
}
function installLazyProp(inst, key, make, enumerable) {
  const proto = claim(inst, key);
  if (!proto)
    return;
  Object.defineProperty(proto, key, {
    configurable: true,
    get() {
      const desc = { configurable: true, writable: true, enumerable, value: void 0 };
      Object.defineProperty(this, key, desc);
      desc.value = make(this);
      Object.defineProperty(this, key, desc);
      return desc.value;
    },
    set(value) {
      Object.defineProperty(this, key, { configurable: true, writable: true, enumerable, value });
    }
  });
}

// node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/core.js
var _a;
var _zodDesc = { value: void 0, enumerable: false };
var _E = "captureStackTrace" in Error ? Error : null;
function newError(Definition) {
  const E = _E;
  if (E) {
    const saved = E.stackTraceLimit;
    if (typeof saved === "number") {
      try {
        E.stackTraceLimit = 0;
      } catch {
        _E = null;
        return new Definition();
      }
      try {
        return new Definition();
      } finally {
        E.stackTraceLimit = saved;
      }
    }
  }
  return new Definition();
}
// @__NO_SIDE_EFFECTS__
function $constructor(name25, initializer2, proto, params) {
  const zodProto = {};
  function Internals(def) {
    this.def = def;
    this.constr = _;
    this.traits = /* @__PURE__ */ new Set();
  }
  Internals.prototype = zodProto;
  const protoMembers = proto;
  const initialized = protoMembers && /* @__PURE__ */ new WeakSet();
  function init(inst, def) {
    if (!inst._zod) {
      _zodDesc.value = new Internals(def);
      try {
        Object.defineProperty(inst, "_zod", _zodDesc);
      } finally {
        _zodDesc.value = void 0;
      }
    } else if (inst._zod.traits.has(name25)) {
      return;
    }
    inst._zod.traits.add(name25);
    initializer2(inst, def);
    if (initialized) {
      const own2 = Object.getPrototypeOf(inst);
      const ctorProto = inst._zod.constr.prototype;
      let up = own2;
      while (up && up !== ctorProto)
        up = Object.getPrototypeOf(up);
      const target = up ?? own2;
      if (!initialized.has(target)) {
        initialized.add(target);
        members(target, protoMembers);
      }
    }
    const proto2 = _.prototype;
    for (const k in proto2) {
      if (!Object.prototype.hasOwnProperty.call(proto2, k))
        continue;
      if (!(k in inst)) {
        inst[k] = proto2[k].bind(inst);
      }
    }
  }
  const Parent = params?.Parent ?? Object;
  class Definition extends Parent {
  }
  Object.defineProperty(Definition, "name", { value: name25 });
  function _(def) {
    const inst = params?.Parent ? newError(Definition) : this;
    init(inst, def);
    const deferred = inst._zod.deferred;
    if (deferred) {
      for (const fn of deferred) {
        fn();
      }
      inst._zod.deferred = void 0;
    }
    const pp = globalThis.__zod_globalConfig?.postProcessor;
    if (pp)
      pp(inst);
    return inst;
  }
  Object.defineProperty(_, "init", { value: init });
  Object.defineProperty(_, Symbol.hasInstance, {
    value: (inst) => {
      if (params?.Parent && inst instanceof params.Parent)
        return true;
      return inst?._zod?.traits?.has(name25);
    }
  });
  Object.defineProperty(_, "name", { value: name25 });
  return _;
}
var $ZodAsyncError = class extends Error {
  constructor() {
    super(`Encountered Promise during synchronous parse. Use .parseAsync() instead.`);
  }
};
var $ZodEncodeError = class extends Error {
  constructor(name25) {
    super(`Encountered unidirectional transform during encode: ${name25}`);
    this.name = "ZodEncodeError";
  }
};
(_a = globalThis).__zod_globalConfig ?? (_a.__zod_globalConfig = {});
var globalConfig = globalThis.__zod_globalConfig;
function config(newConfig) {
  if (newConfig)
    Object.assign(globalConfig, newConfig);
  return globalConfig;
}

// node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/errors.js
function _getMessage() {
  const internals = this._zod;
  internals.message ?? (internals.message = JSON.stringify(internals.def, jsonStringifyReplacer, 2));
  return internals.message;
}
function _setMessage(value) {
  this._zod.message = value;
}
var _messageDesc = {
  get: _getMessage,
  set: _setMessage,
  enumerable: true,
  configurable: true
};
var _issuesDesc = { value: void 0, enumerable: false };
var _installedToString = /* @__PURE__ */ new WeakSet([Object.prototype, Error.prototype]);
var initializer = (inst, def) => {
  inst.name = "$ZodError";
  _issuesDesc.value = def;
  Object.defineProperty(inst, "issues", _issuesDesc);
  _issuesDesc.value = void 0;
  Object.defineProperty(inst, "message", _messageDesc);
  const proto = Object.getPrototypeOf(inst);
  if (!_installedToString.has(proto)) {
    _installedToString.add(proto);
    Object.defineProperty(proto, "toString", {
      configurable: true,
      enumerable: false,
      get() {
        const value = () => this.message;
        Object.defineProperty(this, "toString", { value, configurable: true, writable: true });
        return value;
      },
      set(value) {
        Object.defineProperty(this, "toString", { value, configurable: true, writable: true });
      }
    });
  }
};
var $ZodError = $constructor("$ZodError", initializer);
var $ZodRealError = $constructor("$ZodError", initializer, void 0, {
  Parent: Error
});

// node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/parse.js
var _parse = (_Err) => {
  const fn = (schema, value, _ctx, _params) => {
    const ctx = _ctx ? { ..._ctx, async: false } : { async: false };
    const result = schema._zod.run({ value, issues: [] }, ctx);
    if (result instanceof Promise) {
      throw new $ZodAsyncError();
    }
    if (result.issues.length) {
      const e = new (_params?.Err ?? _Err)(result.issues.map((iss) => finalizeIssue(iss, ctx, config())));
      captureStackTrace(e, _params?.callee ?? fn);
      throw e;
    }
    return result.value;
  };
  return fn;
};
var parse = /* @__PURE__ */ _parse($ZodRealError);
var _parseAsync = (_Err) => {
  const fn = async (schema, value, _ctx, params) => {
    const ctx = _ctx ? { ..._ctx, async: true } : { async: true };
    let result = schema._zod.run({ value, issues: [] }, ctx);
    if (result instanceof Promise)
      result = await result;
    if (result.issues.length) {
      const e = new (params?.Err ?? _Err)(result.issues.map((iss) => finalizeIssue(iss, ctx, config())));
      captureStackTrace(e, params?.callee ?? fn);
      throw e;
    }
    return result.value;
  };
  return fn;
};
var parseAsync = /* @__PURE__ */ _parseAsync($ZodRealError);
var _safeParse = (_Err) => (schema, value, _ctx) => {
  const ctx = _ctx ? { ..._ctx, async: false } : { async: false };
  const result = schema._zod.run({ value, issues: [] }, ctx);
  if (result instanceof Promise) {
    throw new $ZodAsyncError();
  }
  return result.issues.length ? failure(_Err, result.issues, ctx) : { success: true, data: result.value };
};
var safeParse = /* @__PURE__ */ _safeParse($ZodRealError);
function failure(Err, issues, ctx) {
  let error2;
  return {
    success: false,
    get error() {
      if (!error2) {
        error2 = new Err(issues.map((iss) => finalizeIssue(iss, ctx, config())));
        issues = void 0;
        ctx = void 0;
      }
      return error2;
    },
    set error(e) {
      error2 = e;
      issues = void 0;
      ctx = void 0;
    }
  };
}
var _safeParseAsync = (_Err) => async (schema, value, _ctx) => {
  const ctx = _ctx ? { ..._ctx, async: true } : { async: true };
  let result = schema._zod.run({ value, issues: [] }, ctx);
  if (result instanceof Promise)
    result = await result;
  return result.issues.length ? failure(_Err, result.issues, ctx) : { success: true, data: result.value };
};
var safeParseAsync = /* @__PURE__ */ _safeParseAsync($ZodRealError);

// node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/regexes.js
var guid = /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$/;
var httpProtocol = /^https?$/;
var anyString = /^[\s\S]{0,}$/;
var number = /^-?\d+(?:\.\d+)?$/;
var boolean = /^(?:true|false)$/i;

// node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/checks.js
var $ZodCheck = /* @__PURE__ */ $constructor("$ZodCheck", (inst, def) => {
  var _a2;
  inst._zod ?? (inst._zod = {});
  inst._zod.def = def;
  (_a2 = inst._zod).onattach ?? (_a2.onattach = []);
});
var _whenHasLength = (payload) => {
  const val = payload.value;
  return !nullish(val) && val.length !== void 0;
};
var numericOriginMap = {
  number: "number",
  bigint: "bigint",
  object: "date"
};
var $ZodCheckLessThan = /* @__PURE__ */ $constructor("$ZodCheckLessThan", (inst, def) => {
  $ZodCheck.init(inst, def);
  const origin = numericOriginMap[typeof def.value];
  inst._zod.check = (payload) => {
    if (def.inclusive ? payload.value <= def.value : payload.value < def.value) {
      return;
    }
    payload.issues.push({
      origin: numericOriginMap[typeof payload.value] ?? origin,
      code: "too_big",
      maximum: typeof def.value === "object" ? def.value.getTime() : def.value,
      input: payload.value,
      inclusive: def.inclusive,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckGreaterThan = /* @__PURE__ */ $constructor("$ZodCheckGreaterThan", (inst, def) => {
  $ZodCheck.init(inst, def);
  const origin = numericOriginMap[typeof def.value];
  inst._zod.check = (payload) => {
    if (def.inclusive ? payload.value >= def.value : payload.value > def.value) {
      return;
    }
    payload.issues.push({
      origin: numericOriginMap[typeof payload.value] ?? origin,
      code: "too_small",
      minimum: typeof def.value === "object" ? def.value.getTime() : def.value,
      input: payload.value,
      inclusive: def.inclusive,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckNumberFormat = /* @__PURE__ */ $constructor("$ZodCheckNumberFormat", (inst, def) => {
  $ZodCheck.init(inst, def);
  def.format = def.format || "float64";
  const isInt = def.format?.includes("int");
  const origin = isInt ? "int" : "number";
  const [minimum, maximum] = NUMBER_FORMAT_RANGES[def.format];
  inst._zod.check = (payload) => {
    const input = payload.value;
    if (isInt) {
      if (!Number.isInteger(input)) {
        payload.issues.push({
          expected: origin,
          format: def.format,
          code: "invalid_type",
          continue: false,
          input,
          inst
        });
        return;
      }
      if (!Number.isSafeInteger(input)) {
        if (input > 0) {
          payload.issues.push({
            input,
            code: "too_big",
            maximum: Number.MAX_SAFE_INTEGER,
            note: "Integers must be within the safe integer range.",
            inst,
            origin,
            inclusive: true,
            continue: !def.abort
          });
        } else {
          payload.issues.push({
            input,
            code: "too_small",
            minimum: Number.MIN_SAFE_INTEGER,
            note: "Integers must be within the safe integer range.",
            inst,
            origin,
            inclusive: true,
            continue: !def.abort
          });
        }
        return;
      }
    }
    if (input < minimum) {
      payload.issues.push({
        origin: "number",
        input,
        code: "too_small",
        minimum,
        inclusive: true,
        inst,
        continue: !def.abort
      });
    }
    if (input > maximum) {
      payload.issues.push({
        origin: "number",
        input,
        code: "too_big",
        maximum,
        inclusive: true,
        inst,
        continue: !def.abort
      });
    }
  };
});
var $ZodCheckMaxLength = /* @__PURE__ */ $constructor("$ZodCheckMaxLength", (inst, def) => {
  var _a2;
  $ZodCheck.init(inst, def);
  (_a2 = inst._zod.def).when ?? (_a2.when = _whenHasLength);
  inst._zod.check = (payload) => {
    const input = payload.value;
    const units = input.length;
    const length = typeof input === "string" && units > def.maximum ? codePointLength(input) : units;
    if (length <= def.maximum)
      return;
    const origin = getLengthableOrigin(input);
    payload.issues.push({
      origin,
      code: "too_big",
      maximum: def.maximum,
      inclusive: true,
      input,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckMinLength = /* @__PURE__ */ $constructor("$ZodCheckMinLength", (inst, def) => {
  var _a2;
  $ZodCheck.init(inst, def);
  (_a2 = inst._zod.def).when ?? (_a2.when = _whenHasLength);
  inst._zod.check = (payload) => {
    const input = payload.value;
    const units = input.length;
    const length = typeof input === "string" && units >= def.minimum && units < def.minimum * 2 ? codePointLength(input) : units;
    if (length >= def.minimum)
      return;
    const origin = getLengthableOrigin(input);
    payload.issues.push({
      origin,
      code: "too_small",
      minimum: def.minimum,
      inclusive: true,
      input,
      inst,
      continue: !def.abort
    });
  };
});
var $ZodCheckStringFormat = /* @__PURE__ */ $constructor("$ZodCheckStringFormat", (inst, def) => {
  var _a2, _b;
  $ZodCheck.init(inst, def);
  if (def.pattern)
    (_a2 = inst._zod).check ?? (_a2.check = (payload) => {
      def.pattern.lastIndex = 0;
      if (def.pattern.test(payload.value))
        return;
      payload.issues.push({
        origin: "string",
        code: "invalid_format",
        format: def.format,
        input: payload.value,
        ...def.pattern ? { pattern: def.pattern.toString() } : {},
        inst,
        continue: !def.abort
      });
    });
  else
    (_b = inst._zod).check ?? (_b.check = () => {
    });
});
var $ZodCheckRegex = /* @__PURE__ */ $constructor("$ZodCheckRegex", (inst, def) => {
  $ZodCheckStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    def.pattern.lastIndex = 0;
    if (def.pattern.test(payload.value))
      return;
    payload.issues.push({
      origin: "string",
      code: "invalid_format",
      format: "regex",
      input: payload.value,
      pattern: def.pattern.toString(),
      inst,
      continue: !def.abort
    });
  };
});

// node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/versions.js
var version = {
  major: 4,
  minor: 6,
  patch: 7
};

// node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/schemas.js
var $ZodType = /* @__PURE__ */ $constructor("$ZodType", (inst, def) => {
  var _a2;
  inst ?? (inst = {});
  inst._zod.def = def;
  inst._zod.bag = inst._zod.bag || {};
  inst._zod.version = version;
  const defChecks = inst._zod.def.checks;
  const checks = inst._zod.traits.has("$ZodCheck") ? [inst, ...defChecks ?? []] : defChecks?.length ? [...defChecks] : [];
  for (const ch of checks) {
    for (const fn of ch._zod.onattach) {
      fn(inst);
    }
  }
  if (checks.length === 0) {
    (_a2 = inst._zod).deferred ?? (_a2.deferred = []);
    inst._zod.deferred?.push(() => {
      inst._zod.run = inst._zod.parse;
    });
  } else {
    const runChecks = (payload, checks2, ctx) => {
      if (payload.memo)
        return payload;
      let isAborted = aborted(payload);
      let asyncResult;
      for (const ch of checks2) {
        if (ch._zod.def.when) {
          if (explicitlyAborted(payload))
            continue;
          const shouldRun = ch._zod.def.when(payload);
          if (!shouldRun)
            continue;
        } else if (isAborted) {
          continue;
        }
        const currLen = payload.issues.length;
        const _ = ch._zod.check(payload);
        if (_ instanceof Promise && ctx?.async === false) {
          throw new $ZodAsyncError();
        }
        if (asyncResult || _ instanceof Promise) {
          asyncResult = (asyncResult ?? Promise.resolve()).then(async () => {
            await _;
            const nextLen = payload.issues.length;
            if (nextLen === currLen)
              return;
            attachSchema(payload.issues, currLen, inst);
            if (!isAborted)
              isAborted = aborted(payload, currLen);
          });
        } else {
          const nextLen = payload.issues.length;
          if (nextLen === currLen)
            continue;
          attachSchema(payload.issues, currLen, inst);
          if (!isAborted)
            isAborted = aborted(payload, currLen);
        }
      }
      if (asyncResult) {
        return asyncResult.then(() => {
          return payload;
        });
      }
      return payload;
    };
    const handleCanaryResult = (canary, payload, ctx) => {
      if (aborted(canary)) {
        canary.aborted = true;
        return canary;
      }
      const checkResult = runChecks(payload, checks, ctx);
      if (checkResult instanceof Promise) {
        if (ctx.async === false)
          throw new $ZodAsyncError();
        return checkResult.then((checkResult2) => inst._zod.parse(checkResult2, ctx));
      }
      return inst._zod.parse(checkResult, ctx);
    };
    inst._zod.run = (payload, ctx) => {
      if (ctx.skipChecks) {
        return inst._zod.parse(payload, ctx);
      }
      if (ctx.direction === "backward") {
        const canary = inst._zod.parse({ value: payload.value, issues: [] }, { ...ctx, skipChecks: true });
        if (canary instanceof Promise) {
          return canary.then((canary2) => {
            return handleCanaryResult(canary2, payload, ctx);
          });
        }
        return handleCanaryResult(canary, payload, ctx);
      }
      const result = inst._zod.parse(payload, ctx);
      if (result instanceof Promise) {
        if (ctx.async === false)
          throw new $ZodAsyncError();
        return result.then((result2) => runChecks(result2, checks, ctx));
      }
      return runChecks(result, checks, ctx);
    };
  }
}, {
  // Wrappers extend this by installing a richer factory over it; reading it eagerly would defeat the laziness.
  get "~standard"() {
    return hide(this, "~standard", standardProps(this));
  },
  set "~standard"(value) {
    own(this, "~standard", value);
  }
});
var toStandardResult = (r, ctx) => r.issues.length ? { issues: r.issues.map((iss) => finalizeIssue(iss, ctx, config())) } : { value: r.value };
async function validateAsync(inst, value) {
  const ctx = { async: true };
  return toStandardResult(await inst._zod.run({ value, issues: [] }, ctx), ctx);
}
function standardProps(inst) {
  return {
    validate: (value) => {
      const ctx = { async: false };
      try {
        const r = inst._zod.run({ value, issues: [] }, ctx);
        if (!(r instanceof Promise))
          return toStandardResult(r, ctx);
      } catch (_) {
      }
      return validateAsync(inst, value);
    },
    vendor: "zod",
    version: 1
  };
}
var $ZodString = /* @__PURE__ */ $constructor("$ZodString", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.pattern = def.pattern ?? anyString;
  inst._zod.parse = (payload, _) => {
    if (def.coerce)
      try {
        payload.value = String(payload.value);
      } catch (_2) {
      }
    if (typeof payload.value === "string")
      return payload;
    payload.issues.push({
      expected: "string",
      code: "invalid_type",
      input: payload.value,
      inst
    });
    return payload;
  };
});
var $ZodStringFormat = /* @__PURE__ */ $constructor("$ZodStringFormat", (inst, def) => {
  $ZodCheckStringFormat.init(inst, def);
  $ZodString.init(inst, def);
});
var $ZodGUID = /* @__PURE__ */ $constructor("$ZodGUID", (inst, def) => {
  def.pattern ?? (def.pattern = guid);
  $ZodStringFormat.init(inst, def);
});
var URL_BAD_FORMAT = 1;
var URL_UNPARSEABLE = 2;
function canParseURL(input) {
  try {
    if (typeof URL !== "undefined" && typeof URL.canParse === "function")
      return URL.canParse(input);
    new URL(input);
    return true;
  } catch {
    return false;
  }
}
function validateURL(trimmed, def) {
  if (!("normalize" in def) && !("hostname" in def) && !("protocol" in def)) {
    return canParseURL(trimmed) || URL_UNPARSEABLE;
  }
  return parseURLObject(trimmed, def);
}
function parseURLObject(trimmed, def) {
  if (!def.normalize && def.protocol?.source === httpProtocol.source && !/^https?:\/\//i.test(trimmed)) {
    return URL_BAD_FORMAT;
  }
  try {
    if (typeof URL !== "undefined") {
      const URLStatic = URL;
      if (typeof URLStatic.parse === "function")
        return URLStatic.parse(trimmed) ?? URL_UNPARSEABLE;
    }
    return new URL(trimmed);
  } catch {
    return URL_UNPARSEABLE;
  }
}
var asciiTabOrNewline = /[\t\n\r]/g;
function stripTabAndNewline(value) {
  return value.replace(asciiTabOrNewline, "");
}
function urlHostnameOk(url2, hostname) {
  hostname.lastIndex = 0;
  return hostname.test(url2.hostname);
}
function urlProtocolOk(url2, protocol) {
  protocol.lastIndex = 0;
  return protocol.test(url2.protocol.endsWith(":") ? url2.protocol.slice(0, -1) : url2.protocol);
}
var $ZodURL = /* @__PURE__ */ $constructor("$ZodURL", (inst, def) => {
  $ZodStringFormat.init(inst, def);
  inst._zod.check = (payload) => {
    try {
      const trimmed = payload.value.trim();
      const url2 = validateURL(trimmed, def);
      if (url2 === URL_BAD_FORMAT) {
        payload.issues.push({
          code: "invalid_format",
          format: "url",
          note: "Invalid URL format",
          input: payload.value,
          inst,
          continue: !def.abort
        });
        return;
      }
      if (url2 === URL_UNPARSEABLE) {
        payload.issues.push({
          code: "invalid_format",
          format: "url",
          input: payload.value,
          inst,
          continue: !def.abort
        });
        return;
      }
      if (url2 === true) {
        payload.value = stripTabAndNewline(trimmed);
        return;
      }
      if (def.hostname && !urlHostnameOk(url2, def.hostname)) {
        payload.issues.push({
          code: "invalid_format",
          format: "url",
          note: "Invalid hostname",
          pattern: def.hostname.source,
          input: payload.value,
          inst,
          continue: !def.abort
        });
      }
      if (def.protocol && !urlProtocolOk(url2, def.protocol)) {
        payload.issues.push({
          code: "invalid_format",
          format: "url",
          note: "Invalid protocol",
          pattern: def.protocol.source,
          input: payload.value,
          inst,
          continue: !def.abort
        });
      }
      payload.value = def.normalize ? url2.href : stripTabAndNewline(trimmed);
      return;
    } catch (_) {
      payload.issues.push({
        code: "invalid_format",
        format: "url",
        input: payload.value,
        inst,
        continue: !def.abort
      });
    }
  };
});
var $ZodNumber = /* @__PURE__ */ $constructor("$ZodNumber", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.pattern = number;
  inst._zod.parse = (payload, _ctx) => {
    if (def.coerce)
      try {
        payload.value = Number(payload.value);
      } catch (_) {
      }
    const input = payload.value;
    if (typeof input === "number" && !Number.isNaN(input) && Number.isFinite(input)) {
      return payload;
    }
    const received = typeof input === "number" ? Number.isNaN(input) ? "NaN" : !Number.isFinite(input) ? String(input) : void 0 : void 0;
    payload.issues.push({
      expected: "number",
      code: "invalid_type",
      input,
      inst,
      ...received ? { received } : {}
    });
    return payload;
  };
});
var $ZodNumberFormat = /* @__PURE__ */ $constructor("$ZodNumberFormat", (inst, def) => {
  $ZodCheckNumberFormat.init(inst, def);
  $ZodNumber.init(inst, def);
});
var $ZodBoolean = /* @__PURE__ */ $constructor("$ZodBoolean", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.pattern = boolean;
  inst._zod.parse = (payload, _ctx) => {
    if (def.coerce)
      try {
        payload.value = Boolean(payload.value);
      } catch (_) {
      }
    const input = payload.value;
    if (typeof input === "boolean")
      return payload;
    payload.issues.push({
      expected: "boolean",
      code: "invalid_type",
      input,
      inst
    });
    return payload;
  };
});
function capSize(inst, size) {
  const caps = sizeCaps(inst._zod.def.checks);
  if (!caps.length)
    return;
  const cap = Math.min(...caps.map((c) => c[0]));
  const parse2 = inst._zod.parse;
  inst._zod.parse = (payload, ctx) => {
    const n = size(payload.value);
    if (n > cap && !ctx?.skipChecks && ctx?.direction !== "backward") {
      for (const [max, ch] of sizeCaps(inst._zod.def.checks)) {
        if (n > max && ch._zod.def.when(payload)) {
          const start = payload.issues.length;
          ch._zod.check(payload);
          payload.issues[start].continue = false;
          attachSchema(payload.issues, start, inst);
          return payload;
        }
      }
    }
    return parse2(payload, ctx);
  };
}
var arraySize = (input) => Array.isArray(input) ? input.length : -1;
function handleArrayResult(result, final, index) {
  if (result.issues.length) {
    final.issues.push(...prefixIssues(index, result.issues));
  }
  final.value[index] = result.value;
}
var $ZodArray = /* @__PURE__ */ $constructor("$ZodArray", (inst, def) => {
  $ZodType.init(inst, def);
  const memo = globalConfig.memoizer;
  memo?.attach(inst);
  inst._zod.parse = (payload, ctx) => {
    const input = payload.value;
    if (!Array.isArray(input)) {
      payload.issues.push({
        expected: "array",
        code: "invalid_type",
        input,
        inst
      });
      return payload;
    }
    payload.value = memo ? memo.alloc(inst, payload, Array(input.length), ctx) : Array(input.length);
    const proms = [];
    const abortEarly = ctx?.abortEarly;
    for (let i = 0; i < input.length; i++) {
      const item = input[i];
      const result = def.element._zod.run({
        value: item,
        issues: []
      }, ctx);
      if (result instanceof Promise) {
        proms.push(result.then((result2) => handleArrayResult(result2, payload, i)));
      } else {
        handleArrayResult(result, payload, i);
        if (abortEarly && result.issues.length !== 0 && aborted(result))
          break;
      }
    }
    if (proms.length) {
      return Promise.all(proms).then(() => payload);
    }
    return payload;
  };
  capSize(inst, arraySize);
});
function handlePropertyResult(result, final, key, input, optin, optout) {
  const isPresent = key in input;
  const isOptionalOut = optout === "optional";
  if (!isPresent && isOptionalOut && optin === "optional") {
    return;
  }
  if (result.issues.length) {
    if (optin !== void 0 && isOptionalOut && !isPresent) {
      return;
    }
    final.issues.push(...prefixIssues(key, result.issues));
  }
  if (!isPresent && optin === void 0) {
    if (!result.issues.length) {
      final.issues.push({
        code: "invalid_type",
        expected: "nonoptional",
        input: void 0,
        path: [key]
      });
    }
    return;
  }
  if (result.value === void 0) {
    if (isPresent || optin === "defaulted" && !isOptionalOut) {
      final.value[key] = void 0;
    }
  } else {
    final.value[key] = result.value;
  }
}
var NO_SYMBOL_KEYS = [];
function normalizeDef(def) {
  const keys = Object.keys(def.shape);
  const ownSymbols = Object.getOwnPropertySymbols(def.shape);
  const symbolKeys = ownSymbols.length ? ownSymbols : NO_SYMBOL_KEYS;
  const allKeys = symbolKeys.length ? [...keys, ...symbolKeys] : keys;
  for (const k of allKeys) {
    if (!def.shape?.[k]?._zod?.traits?.has("$ZodType")) {
      throw new Error(`Invalid element at key "${String(k)}": expected a Zod schema`);
    }
  }
  const okeys = optionalKeys(def.shape);
  return {
    ...def,
    allKeys,
    symbolKeys,
    // string-only: handleCatchall matches it against `for...in`, which never yields a symbol
    keySet: new Set(keys),
    numKeys: keys.length,
    optionalKeys: new Set(okeys)
  };
}
function handleCatchall(proms, input, payload, ctx, def, inst, abortEarly) {
  const unrecognized = [];
  const keySet = def.keySet;
  const _catchall = def.catchall._zod;
  const t = _catchall.def.type;
  const optin = _catchall.optin;
  const optout = _catchall.optout;
  let seen = 0;
  for (const key in input) {
    if (abortEarly && payload.issues.length !== seen) {
      if (aborted(payload, seen))
        break;
      seen = payload.issues.length;
    }
    if (keySet.has(key))
      continue;
    if (key === "__proto__") {
      if (t === "never")
        unrecognized.push(key);
      continue;
    }
    if (t === "never") {
      unrecognized.push(key);
      continue;
    }
    const r = _catchall.run({ value: input[key], issues: [] }, ctx);
    if (r instanceof Promise) {
      proms.push(r.then((r2) => handlePropertyResult(r2, payload, key, input, optin, optout)));
    } else {
      handlePropertyResult(r, payload, key, input, optin, optout);
    }
  }
  if (unrecognized.length) {
    payload.issues.push({
      code: "unrecognized_keys",
      keys: unrecognized,
      input,
      inst,
      // Describes the shape of the input, not the validity of the parsed value, so it never aborts. The parse still fails; the schema's own checks just get to run first, and an enclosing intersection can reconcile the key against a sibling operand.
      continue: true
    });
  }
  if (!proms.length)
    return payload;
  return Promise.all(proms).then(() => {
    return payload;
  });
}
var $ZodObject = /* @__PURE__ */ $constructor("$ZodObject", (inst, def) => {
  $ZodType.init(inst, def);
  const desc = Object.getOwnPropertyDescriptor(def, "shape");
  const sh = desc?.get ? desc.get.raw : def.shape ?? {};
  if (sh) {
    const get = () => {
      const newSh = { ...sh };
      Object.defineProperty(def, "shape", { value: newSh });
      get.raw = newSh;
      return newSh;
    };
    get.raw = sh;
    Object.defineProperty(def, "shape", { get });
  }
  const _normalized = cached(() => normalizeDef(def));
  defineLazyInternal(inst, "propValues", (zod) => {
    const shape = zod.def.shape;
    const propValues = {};
    for (const key in shape) {
      const field = shape[key]._zod;
      if (field.values) {
        if (!Object.prototype.hasOwnProperty.call(propValues, key)) {
          assignProp(propValues, key, /* @__PURE__ */ new Set());
        }
        for (const v of field.values)
          propValues[key].add(v);
        if (field.optin !== void 0)
          propValues[key].add(void 0);
      }
    }
    return propValues;
  });
  const isObject3 = isObject;
  const catchall = def.catchall;
  let value;
  const memo = globalConfig.memoizer;
  memo?.attach(inst);
  inst._zod.parse = (payload, ctx) => {
    value ?? (value = _normalized.value);
    const input = payload.value;
    if (!isObject3(input)) {
      payload.issues.push({
        expected: "object",
        code: "invalid_type",
        input,
        inst
      });
      return payload;
    }
    payload.value = memo ? memo.alloc(inst, payload, {}, ctx) : {};
    const proms = [];
    const shape = value.shape;
    const abortEarly = ctx?.abortEarly;
    let seen = payload.issues.length;
    for (const key of value.allKeys) {
      if (abortEarly && payload.issues.length !== seen) {
        if (aborted(payload, seen))
          break;
        seen = payload.issues.length;
      }
      if (key === "__proto__")
        continue;
      const el = shape[key];
      const optin = el._zod.optin;
      const optout = el._zod.optout;
      const r = el._zod.run({ value: input[key], issues: [] }, ctx);
      if (r instanceof Promise) {
        proms.push(r.then((r2) => handlePropertyResult(r2, payload, key, input, optin, optout)));
      } else {
        handlePropertyResult(r, payload, key, input, optin, optout);
      }
    }
    if (!catchall) {
      return proms.length ? Promise.all(proms).then(() => payload) : payload;
    }
    return handleCatchall(proms, input, payload, ctx, _normalized.value, inst, abortEarly === true);
  };
});
function handleUnionResults(results, final, inst, ctx) {
  for (const result of results) {
    if (result.issues.length === 0) {
      final.value = result.value;
      return final;
    }
  }
  const nonaborted = results.filter((r) => !aborted(r));
  if (nonaborted.length === 1) {
    final.value = nonaborted[0].value;
    return nonaborted[0];
  }
  final.issues.push({
    code: "invalid_union",
    input: final.value,
    inst,
    errors: results.map((result) => result.issues.map((iss) => finalizeIssue(iss, ctx, config())))
  });
  return final;
}
var $ZodUnion = /* @__PURE__ */ $constructor("$ZodUnion", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "optin", (zod) => zod.def.options.some((o) => o._zod.optin === "defaulted") ? "defaulted" : zod.def.options.some((o) => o._zod.optin !== void 0) ? "optional" : void 0);
  defineLazyInternal(inst, "optout", (zod) => zod.def.options.some((o) => o._zod.optout === "optional") ? "optional" : void 0);
  defineLazyInternal(inst, "values", (zod) => {
    if (zod.def.options.every((o) => o._zod.values)) {
      return new Set(zod.def.options.flatMap((option) => Array.from(option._zod.values)));
    }
    return void 0;
  });
  defineLazyInternal(inst, "pattern", (zod) => {
    if (zod.def.options.every((o) => o._zod.pattern)) {
      const patterns = zod.def.options.map((o) => o._zod.pattern);
      return new RegExp(`^(${patterns.map((p) => cleanRegex(p.source)).join("|")})$`);
    }
    return void 0;
  });
  const first = def.options.length === 1 ? def.options[0]._zod.run : null;
  inst._zod.parse = (payload, ctx) => {
    if (first) {
      return first(payload, ctx);
    }
    let async = false;
    const results = [];
    for (const option of def.options) {
      const result = option._zod.run({
        value: payload.value,
        issues: []
      }, ctx);
      if (result instanceof Promise) {
        results.push(result);
        async = true;
      } else {
        if (result.issues.length === 0)
          return result;
        results.push(result);
      }
    }
    if (!async)
      return handleUnionResults(results, payload, inst, ctx);
    return Promise.all(results).then((results2) => {
      return handleUnionResults(results2, payload, inst, ctx);
    });
  };
});
function discriminatorMap(def) {
  const map2 = /* @__PURE__ */ new Map();
  for (const option of def.options) {
    const values = option._zod.propValues?.[def.discriminator];
    if (!values || values.size === 0)
      throw new Error(`Invalid discriminated union option at index "${def.options.indexOf(option)}"`);
    for (const value of values) {
      if (map2.has(value)) {
        if (value !== void 0)
          throw new Error(`Duplicate discriminator value "${String(value)}"`);
        map2.set(value, null);
      } else {
        map2.set(value, option);
      }
    }
  }
  return map2;
}
var $ZodDiscriminatedUnion = /* @__PURE__ */ $constructor("$ZodDiscriminatedUnion", (inst, def) => {
  def.inclusive = false;
  $ZodUnion.init(inst, def);
  const _super = inst._zod.parse;
  defineLazyInternal(inst, "propValues", (zod) => {
    const propValues = {};
    let undefinedCount = 0;
    for (const option of zod.def.options) {
      const pv = option._zod.propValues;
      if (!pv || Object.keys(pv).length === 0)
        throw new Error(`Invalid discriminated union option at index "${zod.def.options.indexOf(option)}"`);
      if (pv[zod.def.discriminator]?.has(void 0))
        undefinedCount++;
      for (const [k, v] of Object.entries(pv)) {
        if (!Object.prototype.hasOwnProperty.call(propValues, k)) {
          assignProp(propValues, k, /* @__PURE__ */ new Set());
        }
        for (const val of v) {
          propValues[k].add(val);
        }
      }
    }
    if (!zod.def.unionFallback && undefinedCount > 1)
      propValues[zod.def.discriminator]?.delete(void 0);
    return propValues;
  });
  def.options.forEach((option, i) => {
    const propShape = rawShape(option._zod.def);
    if (propShape && !Object.prototype.hasOwnProperty.call(propShape, def.discriminator)) {
      throw new Error(`Invalid discriminated union option at index "${i}"`);
    }
  });
  const disc = cached(() => discriminatorMap(def));
  inst._zod.parse = (payload, ctx) => {
    const input = payload.value;
    if (!isObject(input)) {
      payload.issues.push({
        code: "invalid_type",
        expected: "object",
        input,
        inst
      });
      return payload;
    }
    const value = input?.[def.discriminator];
    const opt = disc.value.get(value);
    if (opt && (value !== void 0 || ctx.direction !== "backward")) {
      return opt._zod.run(payload, ctx);
    }
    if (def.unionFallback || ctx.direction === "backward") {
      return _super(payload, ctx);
    }
    payload.issues.push({
      code: "invalid_union",
      errors: [],
      note: "No matching discriminator",
      discriminator: def.discriminator,
      options: Array.from(disc.value.keys()).filter((value2) => disc.value.get(value2) !== null),
      input,
      path: [def.discriminator],
      inst
    });
    return payload;
  };
});
var $ZodTuple = /* @__PURE__ */ $constructor("$ZodTuple", (inst, def) => {
  $ZodType.init(inst, def);
  const items = def.items;
  const memo = globalConfig.memoizer;
  memo?.attach(inst);
  inst._zod.parse = (payload, ctx) => {
    const input = payload.value;
    if (!Array.isArray(input)) {
      payload.issues.push({
        input,
        inst,
        expected: "tuple",
        code: "invalid_type"
      });
      return payload;
    }
    payload.value = memo ? memo.alloc(inst, payload, [], ctx) : [];
    const proms = [];
    const optinStart = getTupleOptStart(items, "optin");
    const optoutStart = getTupleOptStart(items, "optout");
    if (!def.rest) {
      if (input.length < optinStart) {
        payload.issues.push({
          code: "too_small",
          minimum: optinStart,
          inclusive: true,
          input,
          inst,
          origin: "array"
        });
        return payload;
      }
      if (input.length > items.length) {
        payload.issues.push({
          code: "too_big",
          maximum: items.length,
          inclusive: true,
          input,
          inst,
          origin: "array"
        });
      }
    }
    const itemResults = new Array(items.length);
    const abortEarly = def.rest ? ctx?.abortEarly : void 0;
    let itemAborted = false;
    for (let i = 0; i < items.length; i++) {
      const r = items[i]._zod.run({ value: input[i], issues: [] }, ctx);
      if (r instanceof Promise) {
        proms.push(r.then((rr) => {
          itemResults[i] = rr;
        }));
      } else {
        itemResults[i] = r;
        if (abortEarly && !itemAborted && r.issues.length)
          itemAborted = aborted(r);
      }
    }
    if (def.rest && !itemAborted) {
      let i = items.length - 1;
      const rest = input.slice(items.length);
      let seen = payload.issues.length;
      for (const el of rest) {
        if (abortEarly && payload.issues.length !== seen) {
          if (aborted(payload, seen))
            break;
          seen = payload.issues.length;
        }
        i++;
        const result = def.rest._zod.run({ value: el, issues: [] }, ctx);
        if (result instanceof Promise) {
          proms.push(result.then((r) => handleTupleResult(r, payload, i)));
        } else {
          handleTupleResult(result, payload, i);
        }
      }
    }
    if (proms.length) {
      return Promise.all(proms).then(() => handleTupleResults(itemResults, payload, items, input, optoutStart));
    }
    return handleTupleResults(itemResults, payload, items, input, optoutStart);
  };
});
function getTupleOptStart(items, key) {
  for (let i = items.length - 1; i >= 0; i--) {
    const omittable = key === "optin" ? items[i]._zod.optin !== void 0 : items[i]._zod.optout === "optional";
    if (!omittable)
      return i + 1;
  }
  return 0;
}
function handleTupleResult(result, final, index) {
  if (result.issues.length) {
    final.issues.push(...prefixIssues(index, result.issues));
  }
  final.value[index] = result.value;
}
function handleTupleResults(itemResults, final, items, input, optoutStart) {
  for (let i = 0; i < items.length; i++) {
    const r = itemResults[i];
    const isPresent = i < input.length;
    if (!isPresent && i >= optoutStart && items[i]._zod.optin === "optional") {
      final.value.length = i;
      break;
    }
    if (r.issues.length) {
      if (!isPresent && i >= optoutStart) {
        final.value.length = i;
        break;
      }
      final.issues.push(...prefixIssues(i, r.issues));
    }
    final.value[i] = r.value;
  }
  for (let i = final.value.length - 1; i >= input.length; i--) {
    if (items[i]._zod.optout === "optional" && final.value[i] === void 0) {
      final.value.length = i;
    } else {
      break;
    }
  }
  return final;
}
var $ZodRecord = /* @__PURE__ */ $constructor("$ZodRecord", (inst, def) => {
  $ZodType.init(inst, def);
  const memo = globalConfig.memoizer;
  memo?.attach(inst);
  inst._zod.parse = (payload, ctx) => {
    const input = payload.value;
    if (!isPlainObject(input)) {
      payload.issues.push({
        expected: "record",
        code: "invalid_type",
        input,
        inst
      });
      return payload;
    }
    const proms = [];
    const values = def.keyType._zod.values;
    if (values && !def.partial) {
      payload.value = memo ? memo.alloc(inst, payload, {}, ctx) : {};
      const recordKeys = /* @__PURE__ */ new Set();
      for (const key of values) {
        if (typeof key === "string" || typeof key === "number" || typeof key === "symbol") {
          recordKeys.add(typeof key === "number" ? key.toString() : key);
          if (key === "__proto__")
            continue;
          const keyResult = def.keyType._zod.run({ value: key, issues: [] }, ctx);
          if (keyResult instanceof Promise) {
            throw new Error("Async schemas not supported in object keys currently");
          }
          if (keyResult.issues.length) {
            payload.issues.push({
              code: "invalid_key",
              origin: "record",
              issues: keyResult.issues.map((iss) => finalizeIssue(iss, ctx, config())),
              input: key,
              path: [key],
              inst
            });
            continue;
          }
          const outKey = keyResult.value;
          if (outKey === "__proto__")
            continue;
          const result = def.valueType._zod.run({ value: input[key], issues: [] }, ctx);
          if (result instanceof Promise) {
            proms.push(result.then((result2) => {
              if (result2.issues.length) {
                payload.issues.push(...prefixIssues(key, result2.issues));
              }
              payload.value[outKey] = result2.value;
            }));
          } else {
            if (result.issues.length) {
              payload.issues.push(...prefixIssues(key, result.issues));
            }
            payload.value[outKey] = result.value;
          }
        }
      }
      let unrecognized;
      for (const key in input) {
        if (!recordKeys.has(key)) {
          if (def.mode === "loose") {
            if (key === "__proto__")
              continue;
            payload.value[key] = input[key];
          } else {
            unrecognized = unrecognized ?? [];
            unrecognized.push(key);
          }
        }
      }
      if (unrecognized && unrecognized.length > 0) {
        payload.issues.push({
          code: "unrecognized_keys",
          input,
          inst,
          keys: unrecognized,
          continue: true
        });
      }
    } else {
      payload.value = memo ? memo.alloc(inst, payload, {}, ctx) : {};
      let unrecognized;
      for (const key of Reflect.ownKeys(input)) {
        if (key === "__proto__")
          continue;
        if (!Object.prototype.propertyIsEnumerable.call(input, key))
          continue;
        let keyResult = def.keyType._zod.run({ value: key, issues: [] }, ctx);
        if (keyResult instanceof Promise) {
          throw new Error("Async schemas not supported in object keys currently");
        }
        const checkNumericKey = typeof key === "string" && number.test(key) && keyResult.issues.length;
        if (checkNumericKey) {
          const retryResult = def.keyType._zod.run({ value: Number(key), issues: [] }, ctx);
          if (retryResult instanceof Promise) {
            throw new Error("Async schemas not supported in object keys currently");
          }
          if (retryResult.issues.length === 0) {
            keyResult = retryResult;
          }
        }
        if (keyResult.issues.length) {
          if (def.mode === "loose") {
            payload.value[key] = input[key];
          } else if (values) {
            unrecognized = unrecognized ?? [];
            unrecognized.push(key);
          } else {
            payload.issues.push({
              code: "invalid_key",
              origin: "record",
              issues: keyResult.issues.map((iss) => finalizeIssue(iss, ctx, config())),
              input: key,
              path: [key],
              inst
            });
          }
          continue;
        }
        const outKey = keyResult.value;
        if (outKey === "__proto__")
          continue;
        const result = def.valueType._zod.run({ value: input[key], issues: [] }, ctx);
        if (result instanceof Promise) {
          proms.push(result.then((result2) => {
            if (result2.issues.length) {
              payload.issues.push(...prefixIssues(key, result2.issues));
            }
            payload.value[outKey] = result2.value;
          }));
        } else {
          if (result.issues.length) {
            payload.issues.push(...prefixIssues(key, result.issues));
          }
          payload.value[outKey] = result.value;
        }
      }
      if (unrecognized && unrecognized.length > 0) {
        payload.issues.push({
          code: "unrecognized_keys",
          input,
          inst,
          keys: unrecognized,
          continue: true
        });
      }
    }
    if (proms.length) {
      return Promise.all(proms).then(() => payload);
    }
    return payload;
  };
});
var $ZodEnum = /* @__PURE__ */ $constructor("$ZodEnum", (inst, def) => {
  $ZodType.init(inst, def);
  const values = getEnumValues(def.entries);
  const valuesSet = new Set(values);
  inst._zod.values = valuesSet;
  defineLazyInternal(inst, "pattern", (zod) => {
    const patternValues = getEnumValues(zod.def.entries).filter((k) => propertyKeyTypes.has(typeof k));
    return new RegExp(patternValues.length ? `^(${patternValues.map((o) => escapeRegex(o.toString())).join("|")})$` : "^[^\\s\\S]$");
  });
  inst._zod.parse = (payload, _ctx) => {
    const input = payload.value;
    if (valuesSet.has(input)) {
      return payload;
    }
    payload.issues.push({
      code: "invalid_value",
      values,
      input,
      inst
    });
    return payload;
  };
});
var $ZodLiteral = /* @__PURE__ */ $constructor("$ZodLiteral", (inst, def) => {
  $ZodType.init(inst, def);
  const values = new Set(def.values);
  inst._zod.values = values;
  defineLazyInternal(inst, "pattern", (zod) => {
    const vals = zod.def.values;
    return new RegExp(vals.length ? `^(${vals.map((o) => typeof o === "string" ? escapeRegex(o) : o ? escapeRegex(o.toString()) : String(o)).join("|")})$` : "^[^\\s\\S]$");
  });
  inst._zod.parse = (payload, _ctx) => {
    const input = payload.value;
    if (values.has(input)) {
      return payload;
    }
    payload.issues.push({
      code: "invalid_value",
      values: def.values,
      input,
      inst
    });
    return payload;
  };
});
var $ZodTransform = /* @__PURE__ */ $constructor("$ZodTransform", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.optin = "optional";
  globalConfig.memoizer?.guard(inst);
  inst._zod.parse = (payload, ctx) => {
    if (ctx.direction === "backward") {
      throw new $ZodEncodeError(inst.constructor.name);
    }
    const _out = def.transform(payload.value, payload);
    if (ctx.async) {
      const output = _out instanceof Promise ? _out : Promise.resolve(_out);
      return output.then((output2) => {
        payload.value = output2;
        return payload;
      });
    }
    if (_out instanceof Promise) {
      throw new $ZodAsyncError();
    }
    payload.value = _out;
    return payload;
  };
});
function handleOptionalResult(payload, result) {
  payload.value = result.issues.length ? void 0 : result.value;
  return payload;
}
var $ZodOptional = /* @__PURE__ */ $constructor("$ZodOptional", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "optin", (zod) => zod.def.innerType._zod.optin === "defaulted" ? "defaulted" : "optional");
  inst._zod.optout = "optional";
  defineLazyInternal(inst, "values", (zod) => {
    const values = zod.def.innerType._zod.values;
    return values ? /* @__PURE__ */ new Set([...values, void 0]) : void 0;
  });
  defineLazyInternal(inst, "pattern", (zod) => {
    const pattern = zod.def.innerType._zod.pattern;
    return pattern ? new RegExp(`^(${cleanRegex(pattern.source)})?$`) : void 0;
  });
  inst._zod.parse = (payload, ctx) => {
    if (payload.value === void 0) {
      if (def.innerType._zod.optin !== "defaulted")
        return payload;
      const result = def.innerType._zod.run({ value: payload.value, issues: [] }, ctx);
      if (result instanceof Promise)
        return result.then((result2) => handleOptionalResult(payload, result2));
      return handleOptionalResult(payload, result);
    }
    return def.innerType._zod.run(payload, ctx);
  };
});
var $ZodNullable = /* @__PURE__ */ $constructor("$ZodNullable", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "optin", (zod) => zod.def.innerType._zod.optin);
  defineLazyInternal(inst, "optout", (zod) => zod.def.innerType._zod.optout);
  defineLazyInternal(inst, "pattern", (zod) => {
    const pattern = zod.def.innerType._zod.pattern;
    return pattern ? new RegExp(`^(${cleanRegex(pattern.source)}|null)$`) : void 0;
  });
  defineLazyInternal(inst, "values", (zod) => {
    return zod.def.innerType._zod.values ? /* @__PURE__ */ new Set([...zod.def.innerType._zod.values, null]) : void 0;
  });
  inst._zod.parse = (payload, ctx) => {
    if (payload.value === null)
      return payload;
    return def.innerType._zod.run(payload, ctx);
  };
});
var $ZodDefault = /* @__PURE__ */ $constructor("$ZodDefault", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.optin = "defaulted";
  defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
  inst._zod.parse = (payload, ctx) => {
    if (ctx.direction === "backward") {
      return def.innerType._zod.run(payload, ctx);
    }
    if (payload.value === void 0) {
      payload.value = def.defaultValue;
      return payload;
    }
    const result = def.innerType._zod.run(payload, ctx);
    if (result instanceof Promise) {
      return result.then((result2) => handleDefaultResult(result2, def));
    }
    return handleDefaultResult(result, def);
  };
});
function handleDefaultResult(payload, def) {
  if (payload.value === void 0) {
    payload.value = def.defaultValue;
  }
  return payload;
}
var $ZodPrefault = /* @__PURE__ */ $constructor("$ZodPrefault", (inst, def) => {
  $ZodType.init(inst, def);
  inst._zod.optin = "defaulted";
  defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
  inst._zod.parse = (payload, ctx) => {
    if (ctx.direction === "backward") {
      return def.innerType._zod.run(payload, ctx);
    }
    if (payload.value === void 0) {
      payload.value = def.defaultValue;
    }
    return def.innerType._zod.run(payload, ctx);
  };
});
var $ZodPipe = /* @__PURE__ */ $constructor("$ZodPipe", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazyInternal(inst, "values", (zod) => zod.def.in._zod.values);
  defineLazyInternal(inst, "optin", (zod) => zod.def.in._zod.optin);
  defineLazyInternal(inst, "optout", (zod) => zod.def.out._zod.optout);
  defineLazyInternal(inst, "propValues", (zod) => zod.def.in._zod.propValues);
  inst._zod.parse = (payload, ctx) => {
    if (ctx.direction === "backward") {
      const right = def.out._zod.run(payload, ctx);
      if (right instanceof Promise) {
        return right.then((right2) => handlePipeResult(right2, def.in, ctx));
      }
      return handlePipeResult(right, def.in, ctx);
    }
    const left = def.in._zod.run(payload, ctx);
    if (left instanceof Promise) {
      return left.then((left2) => handlePipeResult(left2, def.out, ctx));
    }
    return handlePipeResult(left, def.out, ctx);
  };
});
function handlePipeResult(left, next, ctx) {
  if (left.issues.some((iss) => iss.code !== "unrecognized_keys")) {
    left.aborted = true;
    return left;
  }
  return next._zod.run({ value: left.value, issues: left.issues }, ctx);
}
var $ZodLazy = /* @__PURE__ */ $constructor("$ZodLazy", (inst, def) => {
  $ZodType.init(inst, def);
  defineLazy(inst._zod, "innerType", () => {
    const d = def;
    if (!d._cachedInner)
      d._cachedInner = def.getter();
    return d._cachedInner;
  });
  defineLazyInternal(inst, "pattern", (zod) => zod.innerType?._zod?.pattern);
  defineLazyInternal(inst, "propValues", (zod) => zod.innerType?._zod?.propValues);
  defineLazyInternal(inst, "optin", (zod) => zod.innerType?._zod?.optin ?? void 0);
  defineLazyInternal(inst, "optout", (zod) => zod.innerType?._zod?.optout ?? void 0);
  inst._zod.parse = (payload, ctx) => {
    const inner = inst._zod.innerType;
    return inner._zod.run(payload, ctx);
  };
});
var $ZodCustom = /* @__PURE__ */ $constructor("$ZodCustom", (inst, def) => {
  $ZodCheck.init(inst, def);
  $ZodType.init(inst, def);
  inst._zod.parse = (payload, _) => {
    return payload;
  };
  inst._zod.check = (payload) => {
    const input = payload.value;
    const r = def.fn(input);
    if (r instanceof Promise) {
      return r.then((r2) => handleRefineResult(r2, payload, input, inst));
    }
    handleRefineResult(r, payload, input, inst);
    return;
  };
});
function handleRefineResult(result, payload, input, inst) {
  if (!result) {
    const _iss = {
      code: "custom",
      input,
      inst,
      // incorporates params.error into issue reporting
      path: [...inst._zod.def.path ?? []],
      // incorporates params.error into issue reporting
      continue: !inst._zod.def.abort
      // params: inst._zod.def.params,
    };
    if (inst._zod.def.params)
      _iss.params = inst._zod.def.params;
    payload.issues.push(issue(_iss));
  }
}

// node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/locales/en.js
var error = () => {
  const Sizable = {
    string: { unit: "characters", verb: "to have" },
    file: { unit: "bytes", verb: "to have" },
    array: { unit: "items", verb: "to have" },
    set: { unit: "items", verb: "to have" },
    map: { unit: "entries", verb: "to have" }
  };
  function getSizing(origin) {
    return Sizable[origin] ?? null;
  }
  const FormatDictionary = {
    regex: "input",
    email: "email address",
    url: "URL",
    emoji: "emoji",
    uuid: "UUID",
    uuidv4: "UUIDv4",
    uuidv6: "UUIDv6",
    nanoid: "nanoid",
    guid: "GUID",
    cuid: "cuid",
    cuid2: "cuid2",
    ulid: "ULID",
    xid: "XID",
    ksuid: "KSUID",
    datetime: "ISO datetime",
    date: "ISO date",
    time: "ISO time",
    duration: "ISO duration",
    ipv4: "IPv4 address",
    ipv6: "IPv6 address",
    mac: "MAC address",
    cidrv4: "IPv4 range",
    cidrv6: "IPv6 range",
    base64: "base64-encoded string",
    base64url: "base64url-encoded string",
    json_string: "JSON string",
    e164: "E.164 number",
    currency_code: "currency code",
    credit_card: "credit card number",
    iban: "IBAN",
    jwt: "JWT",
    template_literal: "input"
  };
  const TypeDictionary = {
    // Compatibility: "nan" -> "NaN" for display
    nan: "NaN"
    // All other type names omitted - they fall back to raw values via ?? operator
  };
  function getTypeName(type, input) {
    if (type === "number" && typeof input === "number" && !Number.isFinite(input)) {
      return String(input);
    }
    return TypeDictionary[type] ?? type;
  }
  return (issue2) => {
    switch (issue2.code) {
      case "invalid_type": {
        const expected = getTypeName(issue2.expected);
        const receivedType = parsedType(issue2.input);
        const received = getTypeName(receivedType, issue2.input);
        return `Invalid input: expected ${expected}, received ${received}`;
      }
      case "invalid_value":
        if (issue2.values.length === 1)
          return `Invalid input: expected ${stringifyPrimitive(issue2.values[0])}`;
        return `Invalid option: expected one of ${joinValues(issue2.values, "|")}`;
      case "too_big": {
        const adj = issue2.exact ? "exactly " : issue2.inclusive ? "<=" : "<";
        const sizing = getSizing(issue2.origin);
        if (sizing)
          return `Too big: expected ${issue2.origin ?? "value"} to have ${adj}${issue2.maximum.toString()} ${sizing.unit ?? "elements"}`;
        return `Too big: expected ${issue2.origin ?? "value"} to be ${adj}${issue2.maximum.toString()}`;
      }
      case "too_small": {
        const adj = issue2.exact ? "exactly " : issue2.inclusive ? ">=" : ">";
        const sizing = getSizing(issue2.origin);
        if (sizing) {
          return `Too small: expected ${issue2.origin} to have ${adj}${issue2.minimum.toString()} ${sizing.unit}`;
        }
        return `Too small: expected ${issue2.origin} to be ${adj}${issue2.minimum.toString()}`;
      }
      case "invalid_format": {
        const _issue = issue2;
        if (_issue.format === "starts_with") {
          return `Invalid string: must start with "${_issue.prefix}"`;
        }
        if (_issue.format === "ends_with")
          return `Invalid string: must end with "${_issue.suffix}"`;
        if (_issue.format === "includes")
          return `Invalid string: must include "${_issue.includes}"`;
        if (_issue.format === "regex")
          return `Invalid string: must match pattern ${_issue.pattern}`;
        return `Invalid ${FormatDictionary[_issue.format] ?? issue2.format}`;
      }
      case "not_multiple_of":
        return `Invalid number: must be a multiple of ${issue2.divisor}`;
      case "unrecognized_keys":
        return `Unrecognized key${issue2.keys.length > 1 ? "s" : ""}: ${joinValues(issue2.keys, ", ")}`;
      case "invalid_key":
        return `Invalid key in ${issue2.origin}`;
      case "invalid_union":
        if (issue2.options && Array.isArray(issue2.options) && issue2.options.length > 0) {
          const opts = issue2.options.map((o) => `'${o}'`).join(" | ");
          return `Invalid discriminator value. Expected ${opts}`;
        }
        if (issue2.inclusive === false) {
          return "Invalid input: more than one option matched";
        }
        return "Invalid input";
      case "invalid_element":
        return `Invalid value in ${issue2.origin}`;
      default:
        return `Invalid input`;
    }
  };
};
function en_default() {
  return {
    localeError: error()
  };
}

// node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/api.js
function snapshotChecks(def) {
  if (def.checks)
    def.checks = [...def.checks];
  return def;
}
// @__NO_SIDE_EFFECTS__
function _string(Class, params) {
  return new Class(snapshotChecks({ type: "string", ...normalizeParams(params) }));
}
// @__NO_SIDE_EFFECTS__
function _guid(Class, params) {
  return new Class({
    type: "string",
    format: "guid",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _url(Class, params) {
  return new Class({
    type: "string",
    format: "url",
    check: "string_format",
    abort: false,
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _number(Class, params) {
  return new Class(snapshotChecks({ type: "number", checks: [], ...normalizeParams(params) }));
}
// @__NO_SIDE_EFFECTS__
function _int(Class, params) {
  return new Class({
    type: "number",
    check: "number_format",
    abort: false,
    format: "safeint",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _boolean(Class, params) {
  return new Class({
    type: "boolean",
    ...normalizeParams(params)
  });
}
// @__NO_SIDE_EFFECTS__
function _lt(value, params) {
  return new $ZodCheckLessThan({
    check: "less_than",
    ...normalizeParams(params),
    value,
    inclusive: false
  });
}
// @__NO_SIDE_EFFECTS__
function _lte(value, params) {
  return new $ZodCheckLessThan({
    check: "less_than",
    ...normalizeParams(params),
    value,
    inclusive: true
  });
}
// @__NO_SIDE_EFFECTS__
function _gt(value, params) {
  return new $ZodCheckGreaterThan({
    check: "greater_than",
    ...normalizeParams(params),
    value,
    inclusive: false
  });
}
// @__NO_SIDE_EFFECTS__
function _gte(value, params) {
  return new $ZodCheckGreaterThan({
    check: "greater_than",
    ...normalizeParams(params),
    value,
    inclusive: true
  });
}
// @__NO_SIDE_EFFECTS__
function _positive(params) {
  return /* @__PURE__ */ _gt(0, params);
}
// @__NO_SIDE_EFFECTS__
function _nonnegative(params) {
  return /* @__PURE__ */ _gte(0, params);
}
// @__NO_SIDE_EFFECTS__
function _maxLength(maximum, params) {
  const ch = new $ZodCheckMaxLength({
    check: "max_length",
    ...normalizeParams(params),
    maximum
  });
  return ch;
}
// @__NO_SIDE_EFFECTS__
function _minLength(minimum, params) {
  return new $ZodCheckMinLength({
    check: "min_length",
    ...normalizeParams(params),
    minimum
  });
}
// @__NO_SIDE_EFFECTS__
function _regex(pattern, params) {
  return new $ZodCheckRegex({
    check: "string_format",
    format: "regex",
    ...normalizeParams(params),
    pattern
  });
}
// @__NO_SIDE_EFFECTS__
function _refine(Class, fn, _params) {
  const schema = new Class({
    type: "custom",
    check: "custom",
    fn,
    ...normalizeParams(_params)
  });
  return schema;
}
// @__NO_SIDE_EFFECTS__
function _superRefine(fn, params) {
  const ch = /* @__PURE__ */ _check((payload) => {
    payload.addIssue = (issue2) => {
      if (typeof issue2 === "string") {
        payload.issues.push(issue(issue2, payload.value, ch._zod.def));
      } else {
        const _issue = issue2;
        if (_issue.fatal)
          _issue.continue = false;
        _issue.code ?? (_issue.code = "custom");
        if (!("input" in _issue))
          _issue.input = payload.value;
        _issue.inst ?? (_issue.inst = ch);
        _issue.continue ?? (_issue.continue = !ch._zod.def.abort);
        payload.issues.push(issue(_issue));
      }
    };
    return fn(payload.value, payload);
  }, params);
  return ch;
}
// @__NO_SIDE_EFFECTS__
function _check(fn, params) {
  const ch = new $ZodCheck({
    check: "custom",
    ...normalizeParams(params)
  });
  ch._zod.check = fn;
  return ch;
}

// node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/mini/schemas.js
var ZodMiniType = /* @__PURE__ */ $constructor("ZodMiniType", (inst, def) => {
  if (!inst._zod)
    throw new Error("Uninitialized schema in ZodMiniType.");
  $ZodType.init(inst, def);
  inst.def = def;
  inst.type = def.type;
}, {
  // `with` is an alias for `check`: the same function object, not a wrapper.
  get with() {
    return this.check;
  },
  set with(value) {
    own(this, "with", value);
  },
  parse(data, params) {
    return parse(this, data, params, { callee: this.parse });
  },
  parseAsync(data, params) {
    return parseAsync(this, data, params, { callee: this.parseAsync });
  },
  safeParse(data, params) {
    return safeParse(this, data, params);
  },
  safeParseAsync(data, params) {
    return safeParseAsync(this, data, params);
  },
  check(...checks) {
    const def = this.def;
    return this.clone({
      ...def,
      checks: [
        ...def.checks ?? [],
        ...checks.map((ch) => typeof ch === "function" ? { _zod: { check: ch, def: { check: "custom" }, onattach: [] } } : ch)
      ]
    }, { parent: true });
  },
  clone(_def, params) {
    return clone(this, _def, params);
  },
  brand() {
    return this;
  },
  register(reg, meta2) {
    reg.add(this, meta2);
    return this;
  },
  apply(fn, ...args) {
    return args.length === 0 ? fn(this) : fn(this, ...args);
  }
});
var ZodMiniString = /* @__PURE__ */ $constructor("ZodMiniString", (inst, def) => {
  $ZodString.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function string2(params) {
  return _string(ZodMiniString, params);
}
var ZodMiniStringFormat = /* @__PURE__ */ $constructor("ZodMiniStringFormat", (inst, def) => {
  $ZodStringFormat.init(inst, def);
  ZodMiniString.init(inst, def);
});
var ZodMiniGUID = /* @__PURE__ */ $constructor("ZodMiniGUID", (inst, def) => {
  $ZodGUID.init(inst, def);
  ZodMiniStringFormat.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function guid2(params) {
  return _guid(ZodMiniGUID, params);
}
var ZodMiniURL = /* @__PURE__ */ $constructor("ZodMiniURL", (inst, def) => {
  $ZodURL.init(inst, def);
  ZodMiniStringFormat.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function url(params) {
  return _url(ZodMiniURL, params);
}
var ZodMiniNumber = /* @__PURE__ */ $constructor("ZodMiniNumber", (inst, def) => {
  $ZodNumber.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function number2(params) {
  return _number(ZodMiniNumber, params);
}
var ZodMiniNumberFormat = /* @__PURE__ */ $constructor("ZodMiniNumberFormat", (inst, def) => {
  $ZodNumberFormat.init(inst, def);
  ZodMiniNumber.init(inst, def);
});
function int(params) {
  return _int(ZodMiniNumberFormat, params);
}
var ZodMiniBoolean = /* @__PURE__ */ $constructor("ZodMiniBoolean", (inst, def) => {
  $ZodBoolean.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function boolean2(params) {
  return _boolean(ZodMiniBoolean, params);
}
var ZodMiniArray = /* @__PURE__ */ $constructor("ZodMiniArray", (inst, def) => {
  $ZodArray.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function array(element, params) {
  return new ZodMiniArray({
    type: "array",
    element,
    ...normalizeParams(params)
  });
}
var ZodMiniObject = /* @__PURE__ */ $constructor("ZodMiniObject", (inst, def) => {
  $ZodObject.init(inst, def);
  ZodMiniType.init(inst, def);
  installLazyProp(inst, "shape", (self) => self._zod.def.shape, false);
});
// @__NO_SIDE_EFFECTS__
function object(shape, params) {
  const def = {
    type: "object",
    shape: shape ?? {},
    ...normalizeParams(params)
  };
  return new ZodMiniObject(def);
}
// @__NO_SIDE_EFFECTS__
function extend2(schema, shape) {
  return extend(schema, shape);
}
var ZodMiniUnion = /* @__PURE__ */ $constructor("ZodMiniUnion", (inst, def) => {
  $ZodUnion.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function union(options, params) {
  return new ZodMiniUnion({
    type: "union",
    options,
    ...normalizeParams(params)
  });
}
var ZodMiniDiscriminatedUnion = /* @__PURE__ */ $constructor("ZodMiniDiscriminatedUnion", (inst, def) => {
  $ZodDiscriminatedUnion.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function discriminatedUnion(discriminator, options, params) {
  return new ZodMiniDiscriminatedUnion({
    type: "union",
    options,
    discriminator,
    ...normalizeParams(params)
  });
}
var ZodMiniTuple = /* @__PURE__ */ $constructor("ZodMiniTuple", (inst, def) => {
  $ZodTuple.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function tuple(items, _paramsOrRest, _params) {
  const hasRest = _paramsOrRest instanceof $ZodType;
  const params = hasRest ? _params : _paramsOrRest;
  const rest = hasRest ? _paramsOrRest : null;
  return new ZodMiniTuple({
    type: "tuple",
    items,
    rest,
    ...normalizeParams(params)
  });
}
var ZodMiniRecord = /* @__PURE__ */ $constructor("ZodMiniRecord", (inst, def) => {
  $ZodRecord.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function record(keyType, valueType, params) {
  if (!valueType || !valueType._zod) {
    return new ZodMiniRecord({
      type: "record",
      keyType: /* @__PURE__ */ string2(),
      valueType: keyType,
      ...normalizeParams(valueType)
    });
  }
  return new ZodMiniRecord({
    type: "record",
    keyType,
    valueType,
    ...normalizeParams(params)
  });
}
var ZodMiniEnum = /* @__PURE__ */ $constructor("ZodMiniEnum", (inst, def) => {
  $ZodEnum.init(inst, def);
  ZodMiniType.init(inst, def);
  inst.options = [...inst._zod.values];
});
// @__NO_SIDE_EFFECTS__
function _enum(values, params) {
  const entries = Array.isArray(values) ? Object.fromEntries(values.map((v) => [v, v])) : values;
  return new ZodMiniEnum({
    type: "enum",
    entries,
    ...normalizeParams(params)
  });
}
var ZodMiniLiteral = /* @__PURE__ */ $constructor("ZodMiniLiteral", (inst, def) => {
  $ZodLiteral.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function literal(value, params) {
  return new ZodMiniLiteral({
    type: "literal",
    values: Array.isArray(value) ? value : [value],
    ...normalizeParams(params)
  });
}
var ZodMiniTransform = /* @__PURE__ */ $constructor("ZodMiniTransform", (inst, def) => {
  $ZodTransform.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function transform(fn) {
  return new ZodMiniTransform({
    type: "transform",
    transform: fn
  });
}
var ZodMiniOptional = /* @__PURE__ */ $constructor("ZodMiniOptional", (inst, def) => {
  $ZodOptional.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function optional(innerType) {
  return new ZodMiniOptional({
    type: "optional",
    innerType
  });
}
var ZodMiniNullable = /* @__PURE__ */ $constructor("ZodMiniNullable", (inst, def) => {
  $ZodNullable.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function nullable(innerType) {
  return new ZodMiniNullable({
    type: "nullable",
    innerType
  });
}
var ZodMiniDefault = /* @__PURE__ */ $constructor("ZodMiniDefault", (inst, def) => {
  $ZodDefault.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function _default(innerType, defaultValue) {
  return new ZodMiniDefault({
    type: "default",
    innerType,
    get defaultValue() {
      return typeof defaultValue === "function" ? defaultValue() : shallowClone(defaultValue);
    }
  });
}
var ZodMiniPrefault = /* @__PURE__ */ $constructor("ZodMiniPrefault", (inst, def) => {
  $ZodPrefault.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function prefault(innerType, defaultValue) {
  return new ZodMiniPrefault({
    type: "prefault",
    innerType,
    get defaultValue() {
      return typeof defaultValue === "function" ? defaultValue() : shallowClone(defaultValue);
    }
  });
}
var ZodMiniPipe = /* @__PURE__ */ $constructor("ZodMiniPipe", (inst, def) => {
  $ZodPipe.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function pipe(in_, out) {
  return new ZodMiniPipe({
    type: "pipe",
    in: in_,
    out
  });
}
var ZodMiniLazy = /* @__PURE__ */ $constructor("ZodMiniLazy", (inst, def) => {
  $ZodLazy.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function _lazy(getter) {
  return new ZodMiniLazy({
    type: "lazy",
    getter
  });
}
var ZodMiniCustom = /* @__PURE__ */ $constructor("ZodMiniCustom", (inst, def) => {
  $ZodCustom.init(inst, def);
  ZodMiniType.init(inst, def);
});
// @__NO_SIDE_EFFECTS__
function refine(fn, _params = {}) {
  return _refine(ZodMiniCustom, fn, _params);
}
// @__NO_SIDE_EFFECTS__
function superRefine(fn, params) {
  return _superRefine(fn, params);
}

// packages/schema/src/zod.ts
config(en_default());

// packages/schema/src/sizing.ts
var BlockAlign = _enum(["left", "center", "right"]);
var BlockWidthFraction = number2().check(_gt(0)).check(_lte(1));
var sizingFields = {
  width: optional(BlockWidthFraction),
  align: optional(BlockAlign)
};

// packages/schema/src/blocks/image.ts
var CROP_EPSILON = 1e-6;
var CropRect = object({
  x: number2().check(_gte(0)).check(_lt(1)),
  y: number2().check(_gte(0)).check(_lt(1)),
  w: number2().check(_gt(0)).check(_lte(1)),
  h: number2().check(_gt(0)).check(_lte(1))
}).check(refine((c) => c.x + c.w <= 1 + CROP_EPSILON && c.y + c.h <= 1 + CROP_EPSILON, { message: "crop window must stay within the source (x+w \u2264 1, y+h \u2264 1)" }));
var ImageBlock = object({
  id: guid2(),
  type: literal("image"),
  // '' is the editor's UNFILLED PLACEHOLDER (UI review G-2, option A ruled
  // 2026-12-05): a draft keeps the image block the teacher made, as it keeps an
  // empty blank, and the pre-publish check refuses it until it has a picture.
  // Any non-empty src must still be a URL. Shared rather than draft-only
  // because drafts open through the same ActivityDocument (parseStoredDocument);
  // sanitize drops an empty image, so no viewer or print ever draws one.
  src: union([literal(""), string2().check(url())]),
  // alt is required for accessibility but defaults to empty string for
  // decorative images. Editors should warn (not block) on empty alt.
  alt: _default(string2(), ""),
  caption: optional(string2()),
  // Variable block sizing: optional width fraction + alignment (sizing.ts).
  // This IS the image display-size mechanism — no separate intrinsic size.
  ...sizingFields,
  // Crop (reframe) — the visible sub-rectangle of the source (docs/design/
  // image-crop.md). `srcAspect` (the source's natural W/H ratio) lets the pure
  // renderer derive the crop pixel aspect A = srcAspect·(w/h) without reading
  // image dimensions. Stored BOTH-OR-NEITHER: an uncropped image carries
  // neither (byte-identical to today). The pairing is enforced in the editor +
  // serialize (not a schema .refine — ImageBlock is a discriminatedUnion member
  // and refined objects can't be discriminated); see serialize.ts + CR-INV-both.
  crop: optional(CropRect),
  srcAspect: optional(number2().check(_positive()))
});

// packages/schema/src/graph-primitives.ts
var AxisConfigShape = object({
  xMin: number2(),
  xMax: number2(),
  yMin: number2(),
  yMax: number2(),
  xGridStep: _default(number2().check(_positive()), 1),
  yGridStep: _default(number2().check(_positive()), 1),
  showGrid: _default(boolean2(), true),
  // When true, a dragged handle snaps to the nearest grid intersection. Keyboard
  // nudge always moves by one grid step regardless (Shift = 0.1 step, fine).
  snapToGrid: _default(boolean2(), true)
});
var AxisConfig = AxisConfigShape.check(refine((a) => a.xMax > a.xMin && a.yMax > a.yMin, { message: "The axis window is empty: the maximum must be greater than the minimum on both axes." }));
var EndpointStyle = _enum(["open", "closed"]);
var CurveDomain = object({
  min: optional(number2()),
  minStyle: optional(EndpointStyle),
  max: optional(number2()),
  maxStyle: optional(EndpointStyle)
});
var LinearModel = object({
  family: literal("linear"),
  slope: number2(),
  intercept: number2(),
  slopeTolerance: _default(number2().check(_nonnegative()), 0.1),
  interceptTolerance: _default(number2().check(_nonnegative()), 0.1)
});
var QuadraticModel = object({
  family: literal("quadratic"),
  a: number2(),
  b: number2(),
  c: number2(),
  aTolerance: _default(number2().check(_nonnegative()), 0.1),
  bTolerance: _default(number2().check(_nonnegative()), 0.1),
  cTolerance: _default(number2().check(_nonnegative()), 0.1)
});
var CubicModel = object({
  family: literal("cubic"),
  a: number2(),
  b: number2(),
  c: number2(),
  d: number2(),
  aTolerance: _default(number2().check(_nonnegative()), 0.1),
  bTolerance: _default(number2().check(_nonnegative()), 0.1),
  cTolerance: _default(number2().check(_nonnegative()), 0.1),
  dTolerance: _default(number2().check(_nonnegative()), 0.1)
});
var QuarticModel = object({
  family: literal("quartic"),
  a: number2(),
  b: number2(),
  c: number2(),
  d: number2(),
  e: number2(),
  aTolerance: _default(number2().check(_nonnegative()), 0.1),
  bTolerance: _default(number2().check(_nonnegative()), 0.1),
  cTolerance: _default(number2().check(_nonnegative()), 0.1),
  dTolerance: _default(number2().check(_nonnegative()), 0.1),
  eTolerance: _default(number2().check(_nonnegative()), 0.1)
});
var AbsoluteModel = object({
  family: literal("absolute"),
  a: number2(),
  h: number2(),
  k: number2(),
  aTolerance: _default(number2().check(_nonnegative()), 0.1),
  hTolerance: _default(number2().check(_nonnegative()), 0.1),
  kTolerance: _default(number2().check(_nonnegative()), 0.1)
});
var SqrtModel = object({
  family: literal("sqrt"),
  a: number2(),
  h: number2(),
  k: number2(),
  aTolerance: _default(number2().check(_nonnegative()), 0.1),
  hTolerance: _default(number2().check(_nonnegative()), 0.1),
  kTolerance: _default(number2().check(_nonnegative()), 0.1)
});
var ExponentialModel = object({
  family: literal("exponential"),
  a: number2(),
  b: number2(),
  aTolerance: _default(number2().check(_nonnegative()), 0.1),
  bTolerance: _default(number2().check(_nonnegative()), 0.1)
});
var LogarithmicModel = object({
  family: literal("logarithmic"),
  a: number2(),
  b: number2(),
  aTolerance: _default(number2().check(_nonnegative()), 0.1),
  bTolerance: _default(number2().check(_nonnegative()), 0.1)
});
var VerticalModel = object({
  family: literal("vertical"),
  x: number2(),
  xTolerance: _default(number2().check(_nonnegative()), 0.1)
});
var FunctionModel = discriminatedUnion("family", [
  LinearModel,
  QuadraticModel,
  CubicModel,
  QuarticModel,
  AbsoluteModel,
  SqrtModel,
  ExponentialModel,
  LogarithmicModel,
  VerticalModel
]);
var DrawableColor = _enum([
  "blue",
  "indigo",
  "teal",
  "green",
  "amber",
  "red",
  "violet",
  "slate"
]);
var PointDrawable = object({
  kind: literal("point"),
  at: tuple([number2(), number2()]),
  label: optional(string2()),
  // open = hollow (excluded), closed = filled. Default closed.
  style: optional(EndpointStyle),
  color: optional(DrawableColor)
});
var CurveDrawable = object({
  kind: literal("curve"),
  model: FunctionModel,
  // Drop 5: dashed boundary + half-plane shading turn a display curve into a
  // pictured inequality; domain restricts it to a ray/segment.
  style: optional(_enum(["solid", "dashed"])),
  shade: optional(_enum(["above", "below", "left", "right"])),
  domain: optional(CurveDomain),
  // Continuation arrowheads on UNBOUNDED ends (textbook convention: arrow =
  // "keeps going", dot = "stops here"). Drawn where the curve exits the visible
  // window; an authored domain bound suppresses that end's arrow (it gets the
  // open/closed dot instead). undefined = true — arrows are the convention,
  // this flag is the opt-out (author call 2026-07-10).
  arrows: optional(boolean2()),
  color: optional(DrawableColor)
});
var ExpressionDrawable = object({
  kind: literal("expression"),
  expression: string2().check(_minLength(1)),
  style: optional(_enum(["solid", "dashed"])),
  // Continuation arrowheads at both window exits (see CurveDrawable.arrows).
  arrows: optional(boolean2()),
  color: optional(DrawableColor)
});
var SegmentDrawable = object({
  kind: literal("segment"),
  from: tuple([number2(), number2()]),
  to: tuple([number2(), number2()]),
  // Drop 5: open/closed endpoint dots ([from, to]). Default closed.
  endpoints: optional(tuple([EndpointStyle, EndpointStyle])),
  // Y7 geometry (D4): a dashed segment — a height, a hidden edge, a
  // construction line. Same vocabulary as curve/expression.style.
  style: optional(_enum(["solid", "dashed"])),
  // A filled arrowhead at `to` — a translation vector shown as a stimulus
  // (arrowhead Drop 1, ruled 2026-10-09). Singular on purpose: ray/curve
  // `arrows` means "keeps going" and defaults ON; this is "points this way"
  // and defaults OFF. An arrowed segment draws NO endpoint dots, on either
  // renderer, whatever `endpoints` says.
  arrow: optional(boolean2()),
  color: optional(DrawableColor)
});
var RayDrawable = object({
  kind: literal("ray"),
  from: tuple([number2(), number2()]),
  through: tuple([number2(), number2()]),
  fromStyle: optional(EndpointStyle),
  // Continuation arrowhead on the unbounded end (see CurveDrawable.arrows).
  arrows: optional(boolean2()),
  color: optional(DrawableColor)
});
var PolygonDrawable = object({
  kind: literal("polygon"),
  vertices: array(tuple([number2(), number2()])).check(_minLength(3)),
  filled: _default(boolean2(), true),
  color: optional(DrawableColor)
});
var Coord = tuple([number2(), number2()]);
var AngleMarkDrawable = object({
  kind: literal("angle_mark"),
  at: Coord,
  from: Coord,
  to: Coord,
  label: optional(string2().check(_minLength(1))),
  style: optional(_enum(["arc", "double", "right"])),
  reflex: optional(boolean2()),
  color: optional(DrawableColor)
});
var TickMarkDrawable = object({
  kind: literal("tick_mark"),
  from: Coord,
  to: Coord,
  count: union([literal(1), literal(2), literal(3)]),
  color: optional(DrawableColor)
});
var ParallelMarkDrawable = object({
  kind: literal("parallel_mark"),
  from: Coord,
  to: Coord,
  count: union([literal(1), literal(2)]),
  color: optional(DrawableColor)
});
var SideLabelDrawable = object({
  kind: literal("side_label"),
  from: Coord,
  to: Coord,
  text: string2().check(_minLength(1))
});
var TextDrawable = object({
  kind: literal("text"),
  at: Coord,
  text: string2().check(_minLength(1))
});
var CuboidDrawable = object({
  kind: literal("cuboid"),
  at: optional(Coord),
  length: number2().check(_positive()),
  width: number2().check(_positive()),
  height: number2().check(_positive()),
  unit: optional(string2().check(_minLength(1))),
  units: optional(boolean2()),
  hidden: optional(boolean2()),
  color: optional(DrawableColor)
});
var Drawable = discriminatedUnion("kind", [
  PointDrawable,
  CurveDrawable,
  ExpressionDrawable,
  SegmentDrawable,
  RayDrawable,
  PolygonDrawable,
  AngleMarkDrawable,
  TickMarkDrawable,
  ParallelMarkDrawable,
  SideLabelDrawable,
  TextDrawable,
  CuboidDrawable
]);

// packages/schema/src/blocks/graph-figure.ts
var GRAPH_FIGURE_CAPTION_MAX = 12;
var GraphFigureBlock = object({
  id: guid2(),
  type: literal("graph_figure"),
  axis: AxisConfig,
  drawables: _default(array(Drawable), []),
  // Y7 geometry slice (y7-figures-and-charts.md). Every field below is read by
  // the viewer's GraphFigure and guarded by tests/components/graph-figure.test.tsx.
  //
  // alt — the figure's accessible name (D11). Absent = "Graph figure".
  alt: optional(string2()),
  // plane — false hides grid, axes and tick labels AND locks x and y to one
  // scale, so angles are true (D3, mechanism per ER-2: on the block, not on
  // AxisConfig, which three other surfaces share). Default true = every
  // figure that existed before this field renders exactly as it did.
  plane: _default(boolean2(), true),
  // toScale — opts a plane-less figure out of the automatic "Not to scale"
  // caption (N8). Meaningless when plane is true (a plane figure never has one).
  toScale: _default(boolean2(), false),
  // caption — a short label drawn in bold above the figure (side-by-side
  // figures, 2026-10-04): the letter a "which diagram?" question names (`A`),
  // or a word ("Before"). AUTHORED, never derived from position, so the source
  // shows the letter beside the mc that refers to it. At most 12 characters: it
  // is a tag for the figure, not its description (that is `alt`). Read by the
  // viewer's GraphFigure; guarded by tests/components/graph-figure.test.tsx.
  caption: optional(string2().check(_minLength(1)).check(_maxLength(GRAPH_FIGURE_CAPTION_MAX))),
  // Width fraction + align (N6), the same fragment image/math/data_plot carry.
  ...sizingFields
});

// packages/schema/src/inline.ts
var BoldMark = object({ type: literal("bold") });
var ItalicMark = object({ type: literal("italic") });
var UnderlineMark = object({ type: literal("underline") });
var CodeMark = object({ type: literal("code") });
var SubscriptMark = object({ type: literal("subscript") });
var SuperscriptMark = object({ type: literal("superscript") });
var HighlightMark = object({ type: literal("highlight") });
var SimpleMark = discriminatedUnion("type", [
  BoldMark,
  ItalicMark,
  UnderlineMark,
  CodeMark,
  SubscriptMark,
  SuperscriptMark,
  HighlightMark
]);
var MathEquivalence = _enum(["value", "form", "exact-form"]);
var MathPrompt = object({
  // Matches the `\placeholder[id]{}` marker in the owning node's latex. NOT a
  // uuid: MathLive placeholder ids may not contain spaces/special characters
  // (uuid hyphens are unsafe), so the editor mints a MathLive-safe token.
  // Document-wide uniqueness (it keys into the blanks map) is an authoring-time
  // invariant, not a schema constraint.
  id: string2().check(_minLength(1)),
  answer: string2().check(_minLength(1)),
  // Alternative acceptable forms ("also accept"). Empty array is the common case.
  acceptableAnswers: _default(array(string2()), []),
  // Equivalence mode: 'value' (default, any expression that evaluates equal) or
  // 'form' (equal AND in the key's form — docs/design/form-grading.md). Absent
  // = 'value'. 'exact-form' is RETIRED (FG-8): still accepted so an old export
  // imports, and upgradeActivityDocument maps it to 'form' on read. Mirrors
  // BlankToken. An unknown value is REFUSED — which is what makes an old
  // function refuse a 'form' document, so the deploy order is a rule.
  equivalence: optional(MathEquivalence),
  // Absolute sampling tolerance. Absent = no extra slack. Mirrors BlankToken.
  tolerance: optional(number2().check(_gte(0)))
});
var InlineMathNode = object({
  type: literal("math_inline"),
  latex: string2(),
  // Model A: optional in-equation gradeable gaps (§MathPrompt). Optional with
  // NO default so a math node authored before Model A — or one with no gaps —
  // re-serializes BYTE-IDENTICALLY (a `.default([])` would materialize `prompts:
  // []` on every legacy node). Same optional-no-default discipline as
  // BlankToken.answerType/tolerance. See docs/design/math-blanks.md (Model A).
  prompts: optional(array(MathPrompt))
});
var HardBreakNode = object({
  type: literal("hard_break")
});
var DefinitionContentText = object({
  type: literal("text"),
  text: string2(),
  marks: _default(array(SimpleMark), [])
});
var DefinitionContentInline = discriminatedUnion("type", [
  DefinitionContentText,
  InlineMathNode,
  HardBreakNode
]);
var DefinitionBlockId = optional(guid2());
var DefinitionParagraphBlock = object({
  id: DefinitionBlockId,
  type: literal("paragraph"),
  content: _default(array(DefinitionContentInline), [])
});
var DefinitionHeadingBlock = object({
  id: DefinitionBlockId,
  type: literal("heading"),
  level: union([literal(1), literal(2), literal(3)]),
  content: _default(array(DefinitionContentInline), [])
});
var DefinitionMathBlock = object({
  id: DefinitionBlockId,
  type: literal("math_block"),
  latex: string2(),
  ...sizingFields
});
var DefinitionImageBlock = object({
  id: DefinitionBlockId,
  type: literal("image"),
  src: string2(),
  alt: _default(string2(), ""),
  ...sizingFields,
  crop: optional(CropRect),
  srcAspect: optional(number2().check(_positive()))
});
var DefinitionListItem = _lazy(
  () => object({
    id: DefinitionBlockId,
    content: _default(array(DefinitionContentInline), []),
    children: optional(array(union([DefinitionBulletListBlock, DefinitionOrderedListBlock])))
  })
);
var DefinitionBulletListBlock = object({
  id: DefinitionBlockId,
  type: literal("bullet_list"),
  items: _default(array(DefinitionListItem), [])
});
var DefinitionOrderedListBlock = object({
  id: DefinitionBlockId,
  type: literal("ordered_list"),
  items: _default(array(DefinitionListItem), [])
});
var DefinitionBlock = discriminatedUnion("type", [
  DefinitionParagraphBlock,
  DefinitionHeadingBlock,
  DefinitionMathBlock,
  DefinitionImageBlock,
  DefinitionBulletListBlock,
  DefinitionOrderedListBlock,
  GraphFigureBlock
]);
var DefinitionMark = object({
  type: literal("definition"),
  content: _default(array(DefinitionBlock), []),
  glossaryKey: optional(string2())
});
function upgradeDefinitionMark(m) {
  let content = m.content;
  const rest = { ...m };
  if (typeof rest.definition === "string" && content === void 0) {
    const text = rest.definition;
    content = text ? [{ type: "text", text }] : [];
  }
  delete rest.definition;
  const INLINE_TYPES = ["text", "math_inline", "hard_break"];
  if (Array.isArray(content) && content.length > 0) {
    const first = content[0];
    if (typeof first?.type === "string" && INLINE_TYPES.includes(first.type)) {
      content = [{ type: "paragraph", content }];
    }
  }
  const image = rest.image;
  delete rest.image;
  if (image !== null && typeof image === "object") {
    const { src, alt } = image;
    if (typeof src === "string" && src) {
      const blocks = Array.isArray(content) ? [...content] : [];
      blocks.push({
        type: "image",
        src,
        alt: typeof alt === "string" ? alt : ""
      });
      content = blocks;
    }
  }
  return { ...rest, content: content ?? [] };
}
var LinkMark = object({
  type: literal("link"),
  href: string2().check(_maxLength(2e3)).check(url()).check(refine((h) => h.startsWith("https://"), { message: "Links must start with https://" }))
});
var Mark = pipe(transform((m) => {
  if (typeof m === "string") return { type: m };
  if (m !== null && typeof m === "object" && m.type === "definition") {
    return upgradeDefinitionMark(m);
  }
  return m;
}), discriminatedUnion("type", [
  BoldMark,
  ItalicMark,
  UnderlineMark,
  CodeMark,
  SubscriptMark,
  SuperscriptMark,
  HighlightMark,
  LinkMark,
  DefinitionMark
]));
var TextNode = object({
  type: literal("text"),
  text: string2(),
  // Default to empty marks array so callers don't need to specify when none.
  marks: _default(array(Mark), [])
});
var MisconceptionId = string2().check(_minLength(1)).check(_maxLength(120));
var InlineNode = discriminatedUnion("type", [
  TextNode,
  InlineMathNode,
  HardBreakNode
]);
var BlankToken = object({
  type: literal("blank"),
  id: guid2(),
  // May be '' in a DRAFT (UI review G-2, 2026-11-13): a teacher who inserts a
  // blank and fills its answer later must not lose it on the next save. The
  // app's pre-publish check (app lib/prePublishCheck.ts, run by the editor's
  // Publish and by "Republish changed") refuses to publish while any blank is
  // empty. publish_activity itself does not check, so this is a client-side
  // guarantee; the grader scores an empty-key blank as never right, never as
  // a free mark (an empty student value is unscored, viewer grading/blanks.ts).
  answer: string2(),
  // Alternative correct answers. Empty array is the common case.
  acceptableAnswers: _default(array(string2()), []),
  // Optional teacher-authored nudge shown when this blank is wrong and no
  // mistakeFeedback entry matches. Rich inline content (formatted text + math).
  hint: optional(array(InlineNode)),
  // Optional list of anticipated wrong answers paired with specific feedback.
  // If the student's wrong answer matches a `match` string (Phase 1: exact
  // match; the strategy-dispatch hook in the runtime supports smarter
  // matching later), the corresponding feedback is shown instead of the
  // generic hint. First match wins. `feedback` is rich inline content.
  // `misconceptionId` binds the anticipated mistake to a named misconception
  // (an opaque `mis.*` tag — the taxonomy lives in the author's catalogue
  // project, not here). The grader returns it on the check verdict, and the
  // stored verdicts row is what makes the aggregate signal queryable.
  mistakeFeedback: optional(array(object({
    match: string2(),
    feedback: array(InlineNode),
    misconceptionId: optional(MisconceptionId)
  }))),
  // Order-independent answer grouping. When true, this blank's answer is
  // interchangeable with the blank immediately before it (in document order,
  // within the same block) — e.g. factoring `(x + ☐)(x + ☐)` where (2,3) and
  // (3,2) are both correct but (2,2) is not. A "group" is a maximal run of
  // adjacent blanks each flagged here; the renderer compiles runs into a
  // shared `data-blank-group` id, and the runtime scores the group with
  // consume-once matching (each correct answer can satisfy only one blank).
  //
  // This boolean is authoring *sugar*: the general model lives in the runtime
  // data-attribute contract (group ids), so richer grouping (non-adjacent,
  // cross-block) can be added later as an additive `group` field without a
  // breaking change. The first blank in a block ignores this flag (no
  // previous blank to group with).
  interchangeableWithPrevious: _default(boolean2(), false),
  // Answer interpretation mode. Absent (= 'text') keeps the Phase 1 behavior:
  // exact string match against answer + acceptableAnswers. 'numeric' tells the
  // runtime to parse BOTH the typed value and each key entry numerically
  // (decimals, fractions like 3/2, mixed numbers like "1 1/2", comma
  // separators, a leading $) and compare within `tolerance` — so 0.5, 1/2,
  // and .50 all satisfy an answer of "1/2". Optional rather than defaulted so
  // documents stored before this field existed re-serialize byte-identically.
  // 'math' (Model B math blanks) grades the typed value as a math EXPRESSION:
  // the runtime lazy-loads the graph-kit and compares by numeric-sampling
  // equivalence (2a ≡ a+a ≡ a*2), NOT string match. See docs/design/math-blanks.md.
  answerType: optional(_enum(["text", "numeric", "math"])),
  // A TEXT blank's case rule (author ruling 2026-11-15, schema-shortlist.md
  // S1). Absent = case is IGNORED ("paris" matches "Paris") — a ruled change
  // from the old exact match. `true` = "Match case" (Mg vs mg). Meaningless on
  // numeric and math blanks, which never read it. Answer-key material: rides
  // BLANK_SECRET_FIELDS. Optional, so older documents re-serialize unchanged.
  // (A boolean, not literal(true): a hand-written `false` must not fail the
  // whole document's parse. Only `true` is ever saved.)
  caseSensitive: optional(boolean2()),
  // Absolute comparison tolerance. For 'numeric': |typed - key| <= tolerance.
  // For 'math': the absolute tolerance passed to the sampling comparison.
  // Absent = exact equality (numeric) / no extra slack (math).
  tolerance: optional(number2().check(_gte(0))),
  // Required unit for a 'numeric' blank ({{=1.5 unit: km/h}}): the student
  // types value AND unit in the one input, the server splits and grades both
  // (value within tolerance AND unit accepted — a missing unit is wrong,
  // which is the whole diagnostic). `unit` is the canonical form the teacher
  // answer key shows; `acceptableUnits` are normalized-equal alternates
  // (km/h vs kph). Meaningful only when answerType is 'numeric'; both are
  // answer-key material and ride BLANK_SECRET_FIELDS. Optional with no
  // default so pre-existing documents re-serialize byte-identically.
  unit: optional(string2().check(_minLength(1))),
  acceptableUnits: optional(array(string2())),
  // Equivalence mode for 'math' blanks: 'value' (default, any expression that
  // evaluates equal) or 'form' ({{===…}}: equal AND in the key's form, D60 —
  // docs/design/form-grading.md). Only meaningful when answerType is 'math';
  // absent = 'value'. 'exact-form' is retired into 'form' (see MathPrompt).
  equivalence: optional(MathEquivalence)
});
var FillInBlankInline = discriminatedUnion("type", [
  TextNode,
  InlineMathNode,
  HardBreakNode,
  BlankToken
]);

// packages/schema/src/blocks/paragraph.ts
var ParagraphBlock = object({
  id: guid2(),
  type: literal("paragraph"),
  content: array(InlineNode),
  // Left / centre / right (schema-shortlist.md S6-a, 2026-11-15). Absent =
  // left, so older documents re-serialize unchanged.
  align: optional(_enum(["center", "right"]))
});

// packages/schema/src/blocks/heading.ts
var HeadingLevel = union([literal(1), literal(2), literal(3)]);
var HeadingBlock = object({
  id: guid2(),
  type: literal("heading"),
  level: HeadingLevel,
  content: array(InlineNode),
  // Left / centre / right (schema-shortlist.md S6-a, 2026-11-15). Absent =
  // left, so older documents re-serialize unchanged.
  align: optional(_enum(["center", "right"]))
});

// packages/schema/src/label.ts
var BlockLabel = discriminatedUnion("mode", [
  object({ mode: literal("auto") }),
  // min(1): an empty custom label is meaningless — author either wants text or
  // wants `none`. Keeps round-trip honest (no empty-string ghosts).
  object({ mode: literal("custom"), text: string2().check(_minLength(1)) }),
  object({ mode: literal("none") })
]);
var labelFields = {
  label: optional(BlockLabel)
};

// packages/schema/src/blocks/math-block.ts
var MathBlock = object({
  id: guid2(),
  type: literal("math_block"),
  latex: string2(),
  // Model A: optional in-equation gradeable gaps (§MathPrompt, inline.ts).
  // Optional with NO default so a math block authored before Model A — or one
  // with no gaps — re-serializes BYTE-IDENTICALLY. See docs/design/math-blanks.md.
  prompts: optional(array(MathPrompt)),
  // Worked explanation revealed post-check, mirroring FillInBlankBlock.solution.
  // Optional; only meaningful on a gap-bearing equation. Never leaks the gap
  // answer directly (the sanctioned reveal, per the runtime's no-leak stance).
  solution: optional(array(InlineNode)),
  // Variable block sizing: optional width fraction + alignment (sizing.ts).
  ...sizingFields,
  // Per-block display label — a gap-bearing equation is a numbered problem by
  // default; custom/none opt out (numbering/label decouple). Inert on a
  // prompt-free display equation (it's never numbered regardless). See label.ts.
  ...labelFields
});

// packages/schema/src/blocks/callout.ts
var CalloutVariant = _enum(["info", "warning", "success", "note"]);
var CalloutBlock = object({
  id: guid2(),
  type: literal("callout"),
  variant: CalloutVariant,
  content: array(InlineNode)
});

// packages/schema/src/blocks/fill-in-blank.ts
var FillInBlankBlock = object({
  id: guid2(),
  type: literal("fill_in_blank"),
  content: array(FillInBlankInline),
  solution: optional(array(InlineNode)),
  skills: _default(array(string2()), []),
  workSpace: optional(number2().check(_gte(0))),
  // Per-block display label (auto/custom/none). Absent = auto =
  // today's numbered behavior. See label.ts.
  ...labelFields
});

// packages/schema/src/blocks/list.ts
var ListItem = _lazy(
  () => object({
    id: guid2(),
    content: array(InlineNode),
    children: optional(array(union([BulletListBlock, OrderedListBlock])))
  })
);
var BulletListBlock = object({
  id: guid2(),
  type: literal("bullet_list"),
  items: array(ListItem)
});
var OrderedListBlock = object({
  id: guid2(),
  type: literal("ordered_list"),
  items: array(ListItem)
});

// packages/schema/src/blocks/interactive-graph.ts
var PointInteraction = object({
  type: literal("plot_point"),
  // One or more correct points; the student must plot all of them. A single
  // point is the common case; multiple supports e.g. "plot the two roots."
  correctPoints: array(tuple([number2(), number2()])).check(_minLength(1)),
  // Per-point tolerance in graph units (a Euclidean/each-axis radius, applied
  // by the kit's scorer). 0.1 default suits a snap-to-grid single point.
  tolerance: _default(number2().check(_nonnegative()), 0.1)
});
var FunctionInteraction = object({
  type: literal("plot_function"),
  models: array(FunctionModel).check(_minLength(1)),
  // Drop 6: optional per-curve domain restrictions ("graph y = 2x + 3 for
  // x >= 0"), parallel to models by index. The freeform parser fills these from
  // a `for …` clause; the widget's endpoint-drag UX is the planned follow-up —
  // until it lands, the domain is authoring metadata drawn on the key, and
  // scoring remains on the curve parameters.
  domains: optional(array(nullable(CurveDomain)))
});
var RegionAnswer = object({
  correctVertices: array(tuple([number2(), number2()])).check(_minLength(3)),
  // 0.9 is strict (near-exact on a snapped grid); lower it for hand-dragged /
  // approximate regions.
  minOverlap: _default(number2().check(_gte(0)).check(_lte(1)), 0.9)
});
var RegionInteraction = object({
  type: literal("shade_region"),
  regions: array(RegionAnswer).check(_minLength(1))
});
var ShadeSideValue = _enum(["above", "below", "left", "right"]);
var InequalityAnswer = object({
  boundary: FunctionModel,
  // true = strict (< / >, dotted boundary); false = inclusive (≤ / ≥, solid).
  strict: boolean2(),
  shadeSide: ShadeSideValue
});
var InequalityInteraction = object({
  type: literal("graph_inequality"),
  inequalities: array(InequalityAnswer).check(_minLength(1))
});
var DisplayInteraction = object({
  type: literal("display"),
  drawables: _default(array(Drawable), [])
});
var RayAnswer = object({
  // The ray's endpoint (scored on position + open/closed style).
  from: tuple([number2(), number2()]),
  // Any second point ON the ray — names the direction; the student's through
  // handle may sit anywhere along the correct ray.
  through: tuple([number2(), number2()]),
  fromStyle: _default(EndpointStyle, "closed"),
  // Endpoint position tolerance in graph units (matches the domain-glider
  // default). Direction is scored by unit-vector alignment kit-side.
  tolerance: _default(number2().check(_nonnegative()), 0.25)
});
var RayInteraction = object({
  type: literal("plot_ray"),
  rays: array(RayAnswer).check(_minLength(1))
});
var SegmentAnswer = object({
  from: tuple([number2(), number2()]),
  to: tuple([number2(), number2()]),
  // [from-endpoint style, to-endpoint style]. Scored order-independently —
  // the student may draw the segment in either direction.
  endpoints: _default(tuple([EndpointStyle, EndpointStyle]), ["closed", "closed"]),
  tolerance: _default(number2().check(_nonnegative()), 0.25)
});
var SegmentInteraction = object({
  type: literal("plot_segment"),
  segments: array(SegmentAnswer).check(_minLength(1))
});
var VectorAnswer = object({
  dx: number2(),
  dy: number2(),
  // Per-component tolerance in graph units — the points answer's default, as
  // the curriculum side was told (B-135): a snapped vector is exact.
  tolerance: _default(number2().check(_nonnegative()), 0.1)
});
var VectorInteraction = object({
  type: literal("plot_vector"),
  vectors: array(VectorAnswer).check(_minLength(1)).check(_maxLength(1))
});
var TransformCurveInteraction = object({
  type: literal("transform_curve"),
  // The parent curve the student sees and transforms. Vertical is not a
  // y = f(x) parent; the schema still admits it (FunctionModel is one union),
  // and the editor steers away from it.
  start: FunctionModel,
  // The target — one model (the array shape matches plot_function so shared
  // machinery reads both; systems of transforms are not a v1 feature).
  models: array(FunctionModel).check(_minLength(1)).check(_maxLength(1)),
  // false = drag-only (a plot_function with a shown start curve). Default true:
  // the typed channel is the point of the variant.
  requireEquation: _default(boolean2(), true)
});
var GraphInteraction = discriminatedUnion("type", [
  PointInteraction,
  FunctionInteraction,
  RegionInteraction,
  InequalityInteraction,
  RayInteraction,
  SegmentInteraction,
  VectorInteraction,
  TransformCurveInteraction,
  DisplayInteraction
]);
var InteractiveGraphBlock = object({
  id: guid2(),
  type: literal("interactive_graph"),
  ...labelFields,
  prompt: array(InlineNode),
  axisConfig: AxisConfig,
  interaction: GraphInteraction,
  // When true, the student gets a "cannot be graphed / no solution" choice, and
  // the answer key may mark THAT as the correct answer (trick questions). The
  // flag lands here (Drop 2); the student control + no-solution response ride the
  // Drop 4 wire bump.
  allowNoSolution: _default(boolean2(), false),
  // Trick questions: when true (requires allowNoSolution), "no solution" IS the
  // correct answer and the drawn answer key is a decoy. A student who selects
  // no-solution is correct; one who draws anything is not.
  noSolutionCorrect: _default(boolean2(), false),
  // Built-in mistake classifiers (swapped coordinates, swapped slope/intercept,
  // right-boundary-wrong-side, …) show a targeted nudge instead of the generic
  // "Not quite" after a check. Default ON; a teacher can switch them off. The
  // classifier catalogue + messages live kit-side (graph-score.ts) — this flag
  // only gates them.
  builtinFeedback: _default(boolean2(), true),
  // Authored anticipated mistakes — the graph twin of BlankToken.mistakeFeedback.
  // `match` is a freeform graph answer in the SAME syntax the authoring formula
  // field accepts ("(4, 3)", "y = x + 2", "y < 2x + 1"); the kit parses it with
  // the same parser and compares against the student's answer with the same
  // tolerances as scoring. First match wins, and an authored match beats a
  // built-in classifier. `feedback` is rich inline content, shown (post-check
  // only) in the block's feedback line.
  // `misconceptionId` binds the entry to a named misconception (opaque
  // `mis.*` tag), same contract as BlankToken.mistakeFeedback.
  mistakeFeedback: _default(array(object({
    match: string2(),
    feedback: array(InlineNode),
    misconceptionId: optional(MisconceptionId)
  })), []),
  solution: optional(array(InlineNode)),
  skills: _default(array(string2()), []),
  // STIMULUS (graded stimuli, 2026-10-04; y7-figures-and-charts.md D9 / Q10):
  // fixed drawables shown WITH a graded question — the pre-image and mirror
  // line of "plot the reflection", the points a line must pass through. It is
  // QUESTION material, never answer material: sanitize keeps it, the student's
  // board draws it under the handles, and the printed student sheet shows it.
  // Never scored (labels never reach a scorer).
  //
  // On the BLOCK, not on each interaction: one field serves all seven graded
  // interactions through one draw path. A `display` graph keeps its own
  // `interaction.drawables` (that picture IS the block); the importer never
  // sets both.
  //
  // Guarded against rendered output by viewer/tests/components/
  // interactive-graph-stimulus.test.tsx and e2e/student/graph-stimulus.e2e.ts.
  stimulus: _default(array(Drawable), []),
  // What the stimulus shows, for a screen reader (optional) — or, on a
  // show-only (display) graph, what the whole board shows. Joined to the
  // graph's accessible name; never holds an answer.
  stimulusAlt: optional(string2()),
  // Variable block sizing: optional width fraction + alignment (sizing.ts).
  // Author-set display footprint for the figure; renderer honors it via the
  // shared .block-sized path. Additive/optional — no schemaVersion bump.
  ...sizingFields
});

// packages/schema/src/blocks/multiple-choice.ts
var ChoiceImage = object({
  src: string2().check(url()),
  alt: _default(string2(), "")
});
var ChoiceGraph = object({
  axis: AxisConfig,
  drawables: _default(array(Drawable), [])
});
var MultipleChoiceOption = object({
  id: guid2(),
  // Rich inline content (formatted text + inline math). Non-empty is an
  // editor concern, not a schema one (mid-edit drafts must save).
  content: array(InlineNode),
  correct: _default(boolean2(), false),
  // Optional per-choice explanation, revealed post-check when this choice was
  // selected. Rich inline content, like blank mistakeFeedback entries.
  feedback: optional(array(InlineNode)),
  // Binds a distractor to a named misconception (opaque `mis.*` tag; the
  // taxonomy lives in the author's catalogue project). Returned on the check
  // verdict when the student selects this choice and it is wrong; the stored
  // verdicts row carries the aggregate signal. Meaningless on a correct
  // choice — the grader never emits it for one.
  misconceptionId: optional(MisconceptionId),
  // Optional figure below the choice text — the additive widening the header
  // comment reserved. Both may technically coexist (image renders first);
  // the editor UI treats them as a single figure slot.
  image: optional(ChoiceImage),
  graph: optional(ChoiceGraph)
});
var MultipleChoiceBlock = object({
  id: guid2(),
  type: literal("multiple_choice"),
  ...labelFields,
  // The question prose (rich inline content, like a problem statement).
  prompt: array(InlineNode),
  choices: array(MultipleChoiceOption).check(_minLength(2)),
  // false = single answer (radios, exactly one selectable); true = "select
  // all that apply" (checkboxes). Scoring is set equality either way.
  multiSelect: _default(boolean2(), false),
  // Keep the authored choice order on paper (S5.5 D17A). Printed VERSIONS
  // shuffle choices to discourage copying, which is wrong for a question whose
  // order carries meaning — "all of the above" has to stay last, and "both A
  // and B" names positions outright. Optional with no default so a document
  // written before this re-serializes byte-identically; absent means shuffle,
  // which is the right default for the overwhelming majority of questions.
  lockChoiceOrder: optional(boolean2()),
  // Worked explanation for the whole problem, revealed post-check regardless
  // of correctness (same contract as FillInBlankBlock.solution).
  solution: optional(array(InlineNode)),
  // A nudge shown after a WRONG check (schema-shortlist.md S3, 2026-11-15).
  // Stricter than a blank's hint, which is served to students: this one is
  // stripped from what they are served and returned only by a wrong check.
  // Absent = the plain ✗.
  hint: optional(array(InlineNode)),
  skills: _default(array(string2()), []),
  // Per-problem print work-space override (rem); absent = inherit the
  // activity-level default (see FillInBlankBlock.workSpace for the CSS
  // custom-property reasoning).
  workSpace: optional(number2().check(_gte(0)))
});

// packages/schema/src/blocks/matching.ts
var MatchingItem = object({
  id: guid2(),
  // Rich inline content (formatted text + inline math). Non-empty is an
  // editor concern, not a schema one (mid-edit drafts must save).
  content: array(InlineNode),
  // Optional figure below the item text (same single-figure-slot treatment
  // as MC choices; image renders first if both are somehow set).
  image: optional(ChoiceImage),
  graph: optional(ChoiceGraph)
});
var MatchingTarget = object({
  id: guid2(),
  content: array(InlineNode),
  image: optional(ChoiceImage),
  graph: optional(ChoiceGraph)
});
var MatchingBlock = object({
  id: guid2(),
  type: literal("matching"),
  ...labelFields,
  // The question prose (rich inline content, like a problem statement).
  prompt: array(InlineNode),
  // Left column, document order.
  items: array(MatchingItem).check(_minLength(2)),
  // Right column; may exceed items (extra targets are distractors). Letters
  // are assigned by position AFTER the publish-time shuffle, never authored.
  targets: array(MatchingTarget).check(_minLength(2)),
  // The correct pairing: item id → target id. Partial during authoring (see
  // header); many-to-one is allowed (the grader's item→target key scores it
  // naturally, and the viewer never restricted docking a target twice).
  key: record(guid2(), guid2()),
  // MC-parity problem chrome (one problem shape, one dashboard row shape).
  solution: optional(array(InlineNode)),
  // A nudge shown after a WRONG check (schema-shortlist.md S3, 2026-11-15).
  // Stricter than a blank's hint, which is served to students: this one is
  // stripped from what they are served and returned only by a wrong check.
  // Absent = the plain ✗.
  hint: optional(array(InlineNode)),
  skills: _default(array(string2()), []),
  workSpace: optional(number2().check(_gte(0)))
});

// packages/schema/src/blocks/correspondence.ts
var TargetColumn = object({
  id: guid2(),
  // Column header ("Graph", "Table", "Description") — rich inline content.
  header: array(InlineNode),
  targets: array(MatchingTarget).check(_minLength(2))
});
var CorrespondenceBlock = object({
  id: guid2(),
  type: literal("correspondence"),
  ...labelFields,
  prompt: array(InlineNode),
  // Anchor column, document order (never shuffled — it is the question).
  items: array(MatchingItem).check(_minLength(2)),
  // 3-way (2 columns) or 4-way (3 columns). Each column shuffles client-side,
  // seeded per blockId+columnId (matching's seededShuffle discipline).
  targetColumns: array(TargetColumn).check(_minLength(2)).check(_maxLength(3)),
  // itemId → (columnId → targetId). Partial during authoring (see header).
  key: record(
    guid2(),
    record(guid2(), guid2())
  ),
  solution: optional(array(InlineNode)),
  skills: _default(array(string2()), []),
  workSpace: optional(number2().check(_gte(0)))
});

// packages/schema/src/blocks/ordering.ts
var OrderingItem = object({
  id: guid2(),
  // Rich inline content (formatted text + inline math). Non-empty is an
  // editor concern, not a schema one (mid-edit drafts must save).
  content: array(InlineNode)
});
var OrderingBlock = object({
  id: guid2(),
  type: literal("ordering"),
  ...labelFields,
  // The question prose (rich inline content, like a problem statement).
  prompt: array(InlineNode),
  // Authored order = correct order. The renderer shuffles deterministically
  // (seeded by block id) for the student-facing arrangement.
  items: array(OrderingItem).check(_minLength(2)),
  // MC-parity problem chrome (one problem shape, one dashboard row shape).
  solution: optional(array(InlineNode)),
  // A nudge shown after a WRONG check (schema-shortlist.md S3, 2026-11-15).
  // Stricter than a blank's hint, which is served to students: this one is
  // stripped from what they are served and returned only by a wrong check.
  // Absent = the plain ✗.
  hint: optional(array(InlineNode)),
  skills: _default(array(string2()), []),
  workSpace: optional(number2().check(_gte(0)))
});

// packages/schema/src/blocks/number-line.ts
var NumberLineConfig = object({
  min: number2(),
  max: number2(),
  // Spacing between LABELED ticks (line units).
  tickStep: _default(number2().check(_positive()), 1),
  // Unlabeled minor ticks drawn between each pair of labeled ticks (0 = none).
  // Visual only — never scored.
  minorTicksPerStep: _default(number2().check(int()).check(_nonnegative()), 0),
  // When true, a dragged handle snaps to the nearest tick (minor if present,
  // else the labeled step). Keyboard nudge always moves by one tick regardless
  // (Shift = fine, one-tenth of a tick).
  snapToTick: _default(boolean2(), true)
});
var NumberLinePointInteraction = object({
  type: literal("plot_point"),
  // Correct positions in line units. A single point is the common case.
  correctPoints: array(number2()).check(_minLength(1)),
  // Match radius in line units (a point is correct within +/- tolerance).
  tolerance: _default(number2().check(_nonnegative()), 0.1)
});
var NumberLineInterval = object({
  min: optional(number2()),
  minStyle: optional(EndpointStyle),
  max: optional(number2()),
  maxStyle: optional(EndpointStyle)
});
var NumberLineIntervalInteraction = object({
  type: literal("plot_interval"),
  correctInterval: NumberLineInterval,
  // Match radius in line units, applied to each present endpoint.
  tolerance: _default(number2().check(_nonnegative()), 0.1)
});
var NumberLineInteraction = discriminatedUnion("type", [
  NumberLinePointInteraction,
  NumberLineIntervalInteraction
]);
var NumberLineBlock = object({
  id: guid2(),
  type: literal("number_line"),
  ...labelFields,
  prompt: array(InlineNode),
  config: NumberLineConfig,
  interaction: NumberLineInteraction,
  solution: optional(array(InlineNode)),
  skills: _default(array(string2()), []),
  // Variable block sizing: optional width fraction + alignment (sizing.ts).
  // Additive/optional — no schemaVersion bump.
  ...sizingFields
});

// packages/schema/src/blocks/data-plot.ts
var DataPlotConfig = extend2(NumberLineConfig, {
  // Equal-width bin size spanning [min, max]; only read when chart ==
  // 'histogram'. Absent → the histogram falls back to `tickStep` as the bin
  // width. Positive.
  binWidth: optional(number2().check(_positive())),
  // Fixed ceiling for the histogram/dot-plot vertical scale. Absent → the
  // scale auto-fits the tallest bar/stack from `data`. A fixed value keeps
  // several plots on a page visually comparable. Positive integer (frequency).
  maxFrequency: optional(number2().check(int()).check(_positive()))
});
var DataPlotChart = _enum(["dotplot", "histogram", "boxplot"]);
var DataPlotDisplayInteraction = object({
  type: literal("display"),
  chart: DataPlotChart
});
var DataPlotDotplotInteraction = object({
  type: literal("build_dotplot")
});
var DataPlotHistogramInteraction = object({
  type: literal("build_histogram")
});
var DataPlotBoxplotInteraction = object({
  type: literal("build_boxplot"),
  // Match radius in line units, applied to each of the five handles. Default
  // half a unit tick.
  tolerance: _default(number2().check(_nonnegative()), 0.5)
});
var DataPlotInteraction = discriminatedUnion("type", [
  DataPlotDisplayInteraction,
  DataPlotDotplotInteraction,
  DataPlotHistogramInteraction,
  DataPlotBoxplotInteraction
]);
var DataPlotBlock = object({
  id: guid2(),
  type: literal("data_plot"),
  ...labelFields,
  prompt: array(InlineNode),
  // The dataset. Single source of truth: the chart is drawn from it and, in
  // build mode, the correct answer is derived from it. Non-empty.
  data: array(number2()).check(_minLength(1)),
  // Seeded dataset (R4): when set, `data` holds a representative literal
  // (editor preview and degraded paths render something honest) and serve +
  // grade splice the named `sample` variable's drawn list over it — the key
  // is computed from the SUBSTITUTED dataset, never from the literal.
  dataVar: optional(string2()),
  config: DataPlotConfig,
  interaction: DataPlotInteraction,
  solution: optional(array(InlineNode)),
  skills: _default(array(string2()), []),
  // Variable block sizing: optional width fraction + alignment (sizing.ts).
  // Additive/optional — no schemaVersion bump.
  ...sizingFields
});

// packages/schema/src/blocks/learning-objectives.ts
var LearningObjectivesBlock = object({
  id: guid2(),
  type: literal("learning_objectives"),
  title: string2(),
  items: array(array(InlineNode))
});

// packages/schema/src/blocks/worked-example.ts
var WorkedExampleChild = discriminatedUnion("type", [
  ParagraphBlock,
  HeadingBlock,
  MathBlock,
  ImageBlock,
  BulletListBlock,
  OrderedListBlock
]);
var WorkedExampleBlock = object({
  id: guid2(),
  type: literal("worked_example"),
  title: string2(),
  content: array(WorkedExampleChild)
});

// packages/schema/src/chart-limits.ts
var CHART_MAX_CATEGORIES = 12;
var CHART_MAX_SERIES = 4;

// packages/schema/src/blocks/chart.ts
var ChartKind = _enum(["bar", "stacked", "clustered", "line"]);
var ChartSeries = object({
  // A NAMED series produces a legend (Q7). One unnamed series is the plain
  // bar chart; the importer refuses unnamed series beside named ones.
  name: optional(string2().check(_minLength(1))),
  // The baseline is ALWAYS zero (Q7: no truncated axes at Y7), so a negative
  // value has nowhere to be drawn.
  values: array(number2().check(_nonnegative())).check(_minLength(1))
});
var ChartBlock = object({
  id: guid2(),
  type: literal("chart"),
  chart: ChartKind,
  // Drawn above the plot, and the hidden data table's caption (N3).
  title: optional(string2()),
  xLabel: optional(string2()),
  yLabel: optional(string2()),
  // Names the chart for a screen reader when present (N3). Optional, unlike
  // a figure's: the data table is always there.
  alt: optional(string2()),
  categories: array(string2().check(_minLength(1))).check(_minLength(1)).check(_maxLength(CHART_MAX_CATEGORIES)),
  series: array(ChartSeries).check(_minLength(1)).check(_maxLength(CHART_MAX_SERIES)),
  // The value axis's top and step. Absent = the next 1/2/5 × 10ⁿ step above
  // the largest value (stacked: the largest total), computed by the renderer.
  yMax: optional(number2().check(_positive())),
  yStep: optional(number2().check(_positive())),
  // Width fraction + align (N6), the same fragment image/math/data_plot carry.
  ...sizingFields
});

// packages/schema/src/blocks/video.ts
var VideoPause = object({
  // Seconds from the start of the clip.
  at: number2().check(_nonnegative()),
  // Where "Rewind" goes. Absent = the previous pause, or the start.
  rewindTo: optional(number2().check(_nonnegative()))
});
var VideoBlock = object({
  id: guid2(),
  type: literal("video"),
  title: string2().check(_minLength(1)),
  url: optional(string2()),
  captions: optional(string2()),
  // The beat hash the clip was recorded against (VP-5). Absent counts as stale.
  recordedAgainst: optional(string2()),
  pauses: array(VideoPause).check(_minLength(1)),
  stale: _default(boolean2(), true),
  // How students first see it (author ruling 2026-11-21). 'open': a full-width
  // frame with the title and a play button. 'collapsed' (and absent, so every
  // catalogue clip): the "Missed this lesson?" card. Either way nothing is
  // fetched from the host until the student presses play (VP-6). Set only from
  // the editor's form; the ```video fence has no key for it.
  display: optional(_enum(["open", "collapsed"]))
});

// packages/schema/src/blocks/faded-worked-example.ts
var FadedWorkedExampleChild = discriminatedUnion("type", [
  ParagraphBlock,
  HeadingBlock,
  MathBlock,
  ImageBlock,
  BulletListBlock,
  OrderedListBlock,
  FillInBlankBlock
]);
var FadedWorkedExampleBlock = object({
  id: guid2(),
  type: literal("faded_worked_example"),
  title: string2(),
  content: array(FadedWorkedExampleChild),
  // The whole box is ONE numbered problem (its number leads the title); the
  // faded fill_in_blank steps are lettered (a), (b)… WITHIN the box instead of
  // consuming worksheet problem numbers. showStepLabels toggles those letters
  // off per box (bare blanks, no gutter) for teachers who want maximum writing
  // room. Defaulted so pre-existing documents (no field) render labelled.
  showStepLabels: _default(boolean2(), true),
  // The box's OWN page label (viewer-numbering N6). It has always been one
  // numbered problem; this is what lets a teacher relabel it ("Warm-up") or
  // unnumber it, the same vocabulary every other numbered type already had.
  // Distinct from showStepLabels, which governs the (a)/(b) letters INSIDE the
  // box — that one is about the steps, this one is about the box.
  ...labelFields
});

// packages/schema/src/blocks/self-explanation.ts
var SelfExplanationBlock = object({
  id: guid2(),
  type: literal("self_explanation"),
  prompt: array(InlineNode),
  placeholder: optional(string2())
});

// packages/schema/src/blocks/free-response.ts
var RubricCriterion = object({
  id: guid2(),
  label: string2().check(_minLength(1)),
  maxPoints: number2().check(_positive()),
  description: optional(string2()),
  // The level this line evidences, from a DoL's `dol_rubric_levels:` (e.g.
  // A/M/E for nz-ncea; curriculum §8, D65 DL-11). Read by the grading view to
  // prefill "DoL passed" when every BASE-level line is at full marks.
  level: optional(string2().check(_minLength(1)).check(_maxLength(8)))
});
var Rubric = object({
  criteria: array(RubricCriterion).check(_minLength(1))
});
var answerFields = {
  /** The canonical answer / marking guide. Teacher-only on every channel. */
  answer: optional(array(InlineNode)),
  /** The post-check explanation — same release rule as every other `solution`. */
  solution: optional(array(InlineNode))
};
var answerSpace = { workSpace: optional(number2().check(_gte(0))) };
var ShortAnswerBlock = object({
  id: guid2(),
  type: literal("short_answer"),
  prompt: array(InlineNode),
  placeholder: optional(string2()),
  ...answerSpace,
  rubric: optional(Rubric),
  ...answerFields,
  ...labelFields
});
var WordCountHint = object({
  min: optional(number2().check(int()).check(_positive())),
  max: optional(number2().check(int()).check(_positive()))
}).check(refine((h) => h.min === void 0 || h.max === void 0 || h.min <= h.max, { message: "wordCountHint.min must be \u2264 max" }));
var EssayBlock = object({
  id: guid2(),
  type: literal("essay"),
  prompt: array(InlineNode),
  placeholder: optional(string2()),
  wordCountHint: optional(WordCountHint),
  ...answerSpace,
  rubric: optional(Rubric),
  ...answerFields,
  ...labelFields
});
var PhotoResponseBlock = object({
  id: guid2(),
  type: literal("photo_response"),
  prompt: array(InlineNode),
  maxPhotos: optional(union([literal(1), literal(2), literal(3)])),
  ...answerSpace,
  rubric: optional(Rubric),
  ...answerFields,
  ...labelFields
});

// packages/schema/src/blocks/table.ts
var TableColumnAlign = _enum(["left", "center", "right"]);
var TableCell = object({
  id: guid2(),
  // The same inline alphabet fill_in_blank's body uses: text with marks,
  // inline math, hard breaks, and blank tokens. Deliberately NOT a block array:
  // it keeps every cell walkable, keeps the schema non-recursive (see the
  // TS7056 note in inline.ts), and keeps a cell a cell rather than a page.
  content: _default(array(FillInBlankInline), [])
});
var TableRow = object({
  id: guid2(),
  cells: _default(array(TableCell), [])
});
var TableBlock = object({
  id: guid2(),
  type: literal("table"),
  // Which axis carries the headers. Two booleans rather than a per-cell flag:
  // a header cell in the MIDDLE of a table is not a thing this vocabulary
  // should be able to express, and the a11y story needs to know which axis
  // names a cell ("Kilograms 2, Cost" reads correctly only if we know where the
  // labels live). `headerColumn` is not decoration — algebra tables are as
  // often transposed (x down the left) as not.
  headerRow: _default(boolean2(), true),
  headerColumn: _default(boolean2(), false),
  // Per-column alignment, index-aligned with each row's cells. Optional with NO
  // default so a table authored without alignment re-serializes byte-identically
  // (the same optional-no-default discipline as BlankToken.answerType). A short
  // array is fine: columns past its end fall back to left.
  columnAligns: optional(array(TableColumnAlign)),
  // The (a)/(b) markers on blank cells. Mirrors faded_worked_example's
  // showStepLabels — off gives a teacher maximum writing room on paper.
  // Defaulted so a document authored before this field renders labelled.
  showCellLabels: _default(boolean2(), true),
  rows: _default(array(TableRow), []),
  // The table's own page label (auto/custom/none), like every numbered type.
  ...labelFields
});

// packages/schema/src/table-blank-ids.ts
function tableBlankIds(block) {
  const ids = [];
  const rows = Array.isArray(block.rows) ? block.rows : [];
  for (const row of rows) {
    const cells = Array.isArray(row?.cells) ? row.cells : [];
    for (const cell of cells) {
      const content = Array.isArray(cell?.content) ? cell.content : [];
      for (const node of content) {
        if (node?.type === "blank" && typeof node.id === "string") {
          ids.push(node.id);
        }
      }
    }
  }
  return ids;
}

// packages/schema/src/blocks/index.ts
var Block = discriminatedUnion("type", [
  ParagraphBlock,
  HeadingBlock,
  MathBlock,
  ImageBlock,
  CalloutBlock,
  FillInBlankBlock,
  BulletListBlock,
  OrderedListBlock,
  InteractiveGraphBlock,
  MultipleChoiceBlock,
  MatchingBlock,
  CorrespondenceBlock,
  OrderingBlock,
  NumberLineBlock,
  DataPlotBlock,
  LearningObjectivesBlock,
  WorkedExampleBlock,
  FadedWorkedExampleBlock,
  SelfExplanationBlock,
  ShortAnswerBlock,
  EssayBlock,
  PhotoResponseBlock,
  GraphFigureBlock,
  ChartBlock,
  TableBlock,
  VideoBlock
]);

// packages/schema/src/block-predicates.ts
var MANUALLY_GRADED_TYPES = ["short_answer", "essay", "photo_response"];
function isManuallyGraded(type) {
  return MANUALLY_GRADED_TYPES.includes(type ?? "");
}
function isGradeable(block) {
  switch (block.type) {
    case "fill_in_blank":
    case "multiple_choice":
    case "matching":
    case "correspondence":
    case "ordering":
    case "number_line":
    case "self_explanation":
    case "short_answer":
    case "essay":
    case "photo_response":
      return true;
    case "interactive_graph":
    case "data_plot":
      return block.interaction.type !== "display";
    case "math_block":
      return (block.prompts?.length ?? 0) > 0;
    // A table is a QUESTION exactly when some cell holds a blank, and a
    // stimulus otherwise (docs/design/table-block.md, ruling 2A). Derived from
    // content rather than an authored flag: a flag can drift, and every drift
    // is either a phantom question in the check payload or a real one that
    // never gets numbered. This is the math_block rule, verbatim.
    case "table":
      return tableBlankIds(block).length > 0;
    // A scaffold container whose faded steps are themselves gradeable.
    case "faded_worked_example":
      return true;
    default:
      return false;
  }
}

// packages/schema/src/layout.ts
var ColumnGridLines = _enum(["inherit", "on", "off"]);
var Column = object({
  id: guid2(),
  // Per-column width weight (fr units). Optional; absent = equal split.
  width: optional(number2().check(_positive())),
  // Reserved work-space floor in rem (a min-height, not a fixed height).
  minHeight: optional(number2().check(_positive())),
  // A column holds a non-empty STACK of blocks (block+). A column can hold a
  // heading followed by several problems — the thing a document tool needs and
  // a one-block-per-row model can't express.
  blocks: array(Block).check(_minLength(1))
});
var Row = object({
  id: guid2(),
  columns: array(Column).check(_minLength(1)).check(_maxLength(6)),
  gridLines: _default(ColumnGridLines, "inherit")
});

// packages/schema/src/seed-vars.ts
var RESERVED_SEED_NAMES = [
  // mathjs constants
  "e",
  "pi",
  "tau",
  "phi",
  "i",
  // the repo's function variables
  "x",
  "y",
  // mathjs functions a key expression can call bare-name
  "mean",
  "median",
  "mode",
  "min",
  "max",
  "sum",
  "std",
  "variance",
  "abs",
  "sqrt",
  "cbrt",
  "log",
  "log2",
  "log10",
  "exp",
  "sin",
  "cos",
  "tan",
  "asin",
  "acos",
  "atan",
  "round",
  "floor",
  "ceil",
  "sign",
  "mod",
  "gcd",
  "lcm",
  "pow",
  "random",
  // literals
  "true",
  "false",
  "null"
];
var SEED_NAME_RE = /^[a-z][a-z0-9_]*$/;
var SeedVarSpec = discriminatedUnion("kind", [
  object({ kind: literal("int"), min: number2().check(int()), max: number2().check(int()) }),
  object({
    kind: literal("list"),
    values: array(number2()).check(_minLength(1)),
    // The author's own spelling of each value, index for index ("1.50"
    // where `values` holds 1.5) — prose shows THIS, so trailing zeros
    // survive (`pens at $1.50 each`); grading binds `values` and stays
    // numeric (1.50 = 1.5). Written by the importer only when some value's
    // spelling differs from String(Number(…)). Refined below: one entry per
    // value, each spelling the SAME number, so the prose can never show a
    // student a value the grader does not use.
    text: optional(array(string2()))
  }),
  object({
    kind: literal("sample"),
    n: number2().check(int()).check(_gte(1)),
    min: number2().check(int()),
    max: number2().check(int())
  })
]).check(superRefine((spec, ctx) => {
  if (spec.kind !== "list" && spec.min > spec.max) {
    ctx.addIssue({
      code: "custom",
      message: `${spec.kind}: min must be \u2264 max`
    });
  }
  if (spec.kind === "list" && spec.text !== void 0) {
    if (spec.text.length !== spec.values.length) {
      ctx.addIssue({
        code: "custom",
        message: "list: text needs one spelling per value"
      });
    } else if (spec.text.some((t, i) => t.trim() === "" || Number(t) !== spec.values[i])) {
      ctx.addIssue({
        code: "custom",
        message: "list: each text spelling must be the same number as its value"
      });
    }
  }
  if (spec.kind === "sample" && spec.n > spec.max - spec.min + 1) {
    ctx.addIssue({
      code: "custom",
      message: "sample: n asks for more distinct values than the range holds"
    });
  }
}));
var SeedVar = object({
  name: string2().check(_regex(SEED_NAME_RE, {
    message: "seed variable names are lowercase: [a-z][a-z0-9_]*"
  })).check(refine((n) => !RESERVED_SEED_NAMES.includes(n), {
    message: "this name is reserved (mathjs constant/function, or x/y)"
  })),
  spec: SeedVarSpec
});
var SeedVars = array(SeedVar).check(superRefine((vars, ctx) => {
  const seen = /* @__PURE__ */ new Set();
  for (const v of vars) {
    if (seen.has(v.name)) {
      ctx.addIssue({
        code: "custom",
        message: `duplicate seed variable name "${v.name}"`
      });
    }
    seen.add(v.name);
  }
}));

// packages/schema/src/bank-seed.ts
var BANK_RESERVED_SEED_NAMES = [
  ...RESERVED_SEED_NAMES,
  "ln",
  "logBase",
  "nthRoot",
  "factorial",
  "nPr",
  "nCr",
  "add",
  "subtract",
  "multiply",
  "divide",
  "unaryMinus",
  "unaryPlus",
  "sec",
  "csc",
  "cot",
  "asec",
  "acsc",
  "acot",
  "sinh",
  "cosh",
  "tanh",
  "asinh",
  "acosh",
  "atanh",
  "and",
  "or",
  "not",
  "xor",
  "to",
  "in",
  "where"
];
var NAME = string2().check(_regex(/^[a-z][a-z0-9_]*$/));
var BankDrawnVar = discriminatedUnion("kind", [
  object({ name: NAME, kind: literal("int"), min: number2().check(int()), max: number2().check(int()) }),
  object({ name: NAME, kind: literal("list"), values: array(number2()).check(_minLength(1)) })
]);
var BankSeedSpec = object({
  drawn: array(BankDrawnVar),
  derived: array(object({ name: NAME, expr: string2().check(_minLength(1)) })),
  where: array(string2().check(_minLength(1)))
});
var BankValueTable = object({
  columns: array(NAME),
  rows: array(array(number2())).check(_minLength(1)),
  total: number2().check(int()).check(_gte(1))
}).check(superRefine((t, ctx) => {
  if (t.rows.some((r) => r.length !== t.columns.length)) {
    ctx.addIssue({ code: "custom", message: "every row has one value per column" });
  }
  if (t.rows.length > t.total) {
    ctx.addIssue({ code: "custom", message: "more valid rows than combinations" });
  }
}));

// packages/schema/src/document.ts
var SectionDol = object({
  skills: array(string2().check(_minLength(1)).check(_maxLength(120))),
  seed: optional(object({ tables: array(BankValueTable).check(_minLength(1)) })),
  retake: boolean2()
});
var Section = object({
  id: guid2(),
  title: optional(string2()),
  isCheckpoint: _default(boolean2(), false),
  pageBreak: optional(boolean2()),
  dol: optional(SectionDol),
  rows: array(Row)
});
var PrintHeader = object({
  name: _default(boolean2(), true),
  date: _default(boolean2(), true),
  period: _default(boolean2(), false),
  class: _default(boolean2(), false),
  score: _default(boolean2(), false),
  custom: _default(array(string2()), [])
});
var PrintConfig = object({
  paperSize: _default(_enum(["letter", "a4"]), "letter"),
  columns: _default(number2().check(int()).check(_gte(1)).check(_lte(3)), 1),
  workSpace: _default(number2().check(_gte(0)), 0),
  fontSize: _default(number2().check(_positive()), 11),
  problemSpacing: _default(number2().check(_gte(0)), 1),
  margin: _default(number2().check(_gte(0)), 0.5),
  gridLines: _default(boolean2(), false),
  printReferencePanel: _default(boolean2(), true),
  printDefinitionGlossary: _default(boolean2(), false),
  header: prefault(PrintHeader, {})
});
var ActivityFont = _enum([
  "default",
  "lexend",
  "atkinson-hyperlegible",
  "andika",
  "comic-neue"
]);
var Typography = object({
  font: _default(ActivityFont, "default"),
  fontSize: _default(number2().check(_gte(12)).check(_lte(24)), 16)
});
var ACTIVITY_TYPES = [
  "worksheet",
  "exit_ticket",
  "warm_up",
  "review",
  "quiz",
  "exam"
];
var ActivityMeta = object({
  title: string2().check(_minLength(1)),
  // .min(1): course is stamped into the
  // activities.course column at publish
  // (0037, taxonomy R1) where it is `not
  // null` — a blank course would publish an
  // empty facet into the catalog. The editor
  // falls back to the default rather than
  // ever sending a blank (ActivityEditor
  // save(), same guard title already has).
  course: _default(string2().check(_minLength(1)), "Algebra II"),
  unit: optional(string2()),
  submissionMode: _default(_enum(["single", "locked", "free"]), "free"),
  activityType: _default(_enum(ACTIVITY_TYPES), "worksheet"),
  answerFeedback: _default(_enum(["immediate", "on_check"]), "on_check"),
  skills: _default(array(string2()), []),
  print: prefault(PrintConfig, {}),
  typography: optional(Typography),
  // Seeded per-student variables (wishlist
  // #6). Optional with NO default (R11): a
  // .default([]) would materialize on every
  // parse→save and trip the batch importer's
  // hand-edit fingerprint on every file.
  seedVars: optional(SeedVars)
});
var ReferencePanel = object({
  title: optional(string2()),
  blocks: array(Block)
});
var RegressionModel = _enum([
  "linear",
  "quadratic",
  "exponential",
  "logarithmic"
]);
var CalculatorRestrictions = object({
  mode: _default(_enum(["scientific", "graphing"]), "scientific"),
  allowTrig: _default(boolean2(), true),
  allowLogExp: _default(boolean2(), true),
  // Inequality rows in the graphing expression list (calculator-parity batch).
  // Additive + defaulted like the other gates — no schemaVersion bump; the kit
  // reads a missing value as permissive, so old published pages stay full-tool.
  allowInequalities: _default(boolean2(), true),
  allowedRegressionModels: _default(array(RegressionModel), ["linear", "quadratic", "exponential", "logarithmic"]),
  // Stage 4: cap on the graphing expression list. ABSENT = unlimited (the
  // permissive default — optional, not defaulted, so it stays out of stored
  // docs unless a teacher sets it). Graphing mode only.
  maxExpressions: optional(number2().check(int()).check(_gte(1)).check(_lte(50)))
});
var CalculatorTool = object({
  enabled: _default(boolean2(), false),
  restrictions: prefault(CalculatorRestrictions, {})
});
var GuideBlock = discriminatedUnion("type", [
  ParagraphBlock,
  HeadingBlock,
  MathBlock,
  BulletListBlock,
  OrderedListBlock
]);
var GUIDE_BLOCK_TYPES = new Set(
  GuideBlock.def.options.map((o) => o.shape.type.def.values[0])
);
var TeacherGuide = object({
  blocks: array(GuideBlock).check(_minLength(1))
});
var ActivityDocument = object({
  schemaVersion: literal(2),
  meta: ActivityMeta,
  sections: array(Section),
  referencePanel: optional(ReferencePanel),
  calculator: optional(CalculatorTool),
  teacherGuide: optional(TeacherGuide)
});

// packages/schema/src/upgrade.ts
var ACTIVITY_SCHEMA_VERSION = 2;
var UpgradeError = class extends Error {
  constructor(message, storedVersion) {
    super(message);
    this.storedVersion = storedVersion;
    this.name = "UpgradeError";
  }
  storedVersion;
};
var UPGRADES = [];
function retireShapes(node) {
  if (Array.isArray(node)) {
    let changed = false;
    const out2 = node.map((n) => {
      const r = retireShapes(n);
      if (r !== n) changed = true;
      return r;
    });
    return changed ? out2 : node;
  }
  if (node === null || typeof node !== "object") return node;
  const obj = node;
  if (obj.type === "problem") {
    return { id: obj.id, type: "paragraph", content: retireShapes(obj.content) };
  }
  let out = null;
  for (const [k, v] of Object.entries(obj)) {
    const r = k === "equivalence" && v === "exact-form" ? "form" : retireShapes(v);
    if (r !== v) {
      out ??= { ...obj };
      out[k] = r;
    }
  }
  return out ?? obj;
}
function upgradeActivityDocument(raw) {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    throw new UpgradeError("Stored content is not an object");
  }
  const stored = raw;
  const version2 = stored.schemaVersion;
  if (typeof version2 !== "number" || !Number.isInteger(version2)) {
    throw new UpgradeError("Stored content has no integer schemaVersion");
  }
  if (version2 > ACTIVITY_SCHEMA_VERSION) {
    throw new UpgradeError(
      `Stored schemaVersion ${version2} is newer than this build's ${ACTIVITY_SCHEMA_VERSION} \u2014 refusing to guess`,
      version2
    );
  }
  let current = stored;
  let at = version2;
  while (at < ACTIVITY_SCHEMA_VERSION) {
    const step = UPGRADES.find((u) => u.from === at);
    if (!step) {
      throw new UpgradeError(
        `No upgrade path from schemaVersion ${at} \u2014 cannot serve`,
        version2
      );
    }
    current = step.run(current);
    at += 1;
  }
  current = retireShapes(current);
  const parsed = ActivityDocument.safeParse(current);
  if (!parsed.success) {
    throw new UpgradeError(
      `Content failed validation at schemaVersion ${at}: ` + parsed.error.issues.slice(0, 3).map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
      version2
    );
  }
  return { doc: parsed.data, fromSchemaVersion: version2 };
}

// packages/schema/src/video-beat.ts
function blocksOf(section) {
  return section.rows.flatMap((row) => row.columns.flatMap((column) => column.blocks));
}
function videoPauseTargets(section, video) {
  const blocks = blocksOf(section);
  const from = blocks.findIndex((block) => block.id === video.id);
  return blocks.slice(from + 1).filter((block) => block.type === "faded_worked_example");
}
function clipIsPlaced(section, video, meta2) {
  return meta2.activityType !== "quiz" && meta2.activityType !== "exam" && meta2.submissionMode !== "locked" && section.dol == null && blocksOf(section).filter((block) => block.type === "video").length === 1 && video.pauses.length >= 1 && video.pauses.length <= videoPauseTargets(section, video).length;
}

// packages/viewer/src/check/wire.ts
var CHECK_WIRE_VERSION = 4;
function emptySectionResponses() {
  return {
    blanks: {},
    choices: {},
    matches: {},
    correspondences: {},
    orderings: {},
    freeText: {},
    graphs: {},
    photos: {}
  };
}
var MAX_BATCH_SECTIONS = 20;

// packages/viewer/src/sanitize/https.ts
function isHttpsHref(href) {
  if (typeof href !== "string" || href.length > 2e3) return false;
  try {
    const u = new URL(href);
    return u.protocol === "https:" && u.username === "" && u.password === "";
  } catch {
    return false;
  }
}

// packages/viewer/src/registry/registry.ts
var BLANK_SECRET_FIELDS = [
  "answer",
  "acceptableAnswers",
  "mistakeFeedback",
  "tolerance",
  "equivalence",
  // The required unit and its alternates are answer-key material: a served
  // unit would prompt the very recall the unit-bearing blank tests.
  "unit",
  "acceptableUnits",
  // How the key is matched is grading config, like tolerance (S1, 2026-11-15).
  "caseSensitive"
];
var MATH_PROMPT_SECRET_FIELDS = [
  "answer",
  "acceptableAnswers",
  "equivalence",
  "tolerance"
];
var blockRegistry = {
  paragraph: {
    type: "paragraph",
    family: "static",
    interactivity: "container",
    category: "content",
    numbered: "never",
    analyticsKey: "paragraph",
    sanitize: { strip: [] },
    print: { breakInside: "auto", treatment: "prose" }
  },
  heading: {
    type: "heading",
    family: "static",
    interactivity: "container",
    category: "content",
    numbered: "never",
    analyticsKey: "heading",
    sanitize: { strip: [] },
    print: { breakInside: "auto", treatment: "prose", keepWithNext: true }
  },
  math_block: {
    type: "math_block",
    // Gap-bearing (Model A prompts) → auto-gradable + numbered + interactive;
    // a plain display equation resolves static through familyOf().
    family: "auto_gradable",
    interactivity: "interactive",
    category: "content",
    // faithful: renderer emits content even when gap-bearing
    numbered: "when_gradable",
    analyticsKey: "math_block",
    sanitize: { strip: ["solution"] },
    // WAS a faithful oddity (absent from the baseline break-inside:avoid list,
    // so a numbered display equation could split across a page). FIXED by
    // ruling S5-OV6 — still not in the showAnswers set, which is the separate
    // answer-key-variant question S5.5 owns.
    print: { breakInside: "avoid", treatment: "underline-blanks" }
  },
  image: {
    type: "image",
    family: "static",
    interactivity: "container",
    category: "content",
    numbered: "never",
    analyticsKey: "image",
    sanitize: { strip: [] },
    print: { breakInside: "auto", treatment: "figure" }
  },
  callout: {
    type: "callout",
    family: "static",
    interactivity: "container",
    category: "content",
    numbered: "never",
    analyticsKey: "callout",
    sanitize: { strip: [] },
    print: { breakInside: "auto", treatment: "variant-border-box" }
  },
  fill_in_blank: {
    type: "fill_in_blank",
    family: "auto_gradable",
    interactivity: "interactive",
    category: "question",
    numbered: "always",
    analyticsKey: "fill_in_blank",
    sanitize: { strip: ["solution"] },
    print: { breakInside: "avoid", treatment: "underline-blanks" }
  },
  bullet_list: {
    type: "bullet_list",
    family: "static",
    interactivity: "container",
    category: "content",
    numbered: "never",
    analyticsKey: "bullet_list",
    sanitize: { strip: [] },
    print: { breakInside: "auto", treatment: "prose" }
  },
  ordered_list: {
    type: "ordered_list",
    family: "static",
    interactivity: "container",
    category: "content",
    numbered: "never",
    analyticsKey: "ordered_list",
    sanitize: { strip: [] },
    print: { breakInside: "auto", treatment: "prose" }
  },
  interactive_graph: {
    type: "interactive_graph",
    family: "auto_gradable",
    // display variant resolves static via familyOf()
    interactivity: "interactive",
    category: "question",
    // display variant resolves content via categoryOf()
    numbered: "when_gradable",
    analyticsKey: "interactive_graph",
    variants: [
      "plot_point",
      "plot_function",
      "shade_region",
      "graph_inequality",
      "plot_ray",
      "plot_segment",
      "plot_vector",
      "transform_curve",
      "display"
    ],
    sanitize: {
      // The widget needs handle count / family, which live in the key the
      // viewer never gets. Derived + whitelisted; see SanitizeSpec.
      deriveQuestionShape: true,
      // Variant-scoped keys: paths that don't exist on an instance's
      // interaction simply don't match. `allowNoSolution` SURVIVES (it renders
      // the "no solution" control); `noSolutionCorrect` is the answer.
      strip: [
        "interaction.correctPoints",
        "interaction.tolerance",
        "interaction.models",
        "interaction.domains",
        "interaction.regions",
        "interaction.inequalities",
        "interaction.rays",
        "interaction.segments",
        "interaction.vectors",
        "mistakeFeedback",
        "solution",
        "noSolutionCorrect",
        "builtinFeedback"
      ]
    },
    print: { breakInside: "avoid", treatment: "static-svg" }
  },
  multiple_choice: {
    type: "multiple_choice",
    family: "auto_gradable",
    interactivity: "interactive",
    category: "question",
    numbered: "always",
    analyticsKey: "multiple_choice",
    sanitize: {
      // Per-choice feedback returns via the check RPC (2.1A), like blanks'.
      // misconceptionId is server-side metadata (a distractor→registry
      // binding); a pre-check client could otherwise read which wrong
      // answers were anticipated.
      strip: [
        "choices[].correct",
        "choices[].feedback",
        "choices[].misconceptionId",
        "solution",
        // S3 (2026-11-15): returned only by a wrong check, like a blank's.
        "hint"
      ]
    },
    print: {
      breakInside: "avoid",
      treatment: "choice-letters",
      // Printed versions rearrange the choices; a question that says "all of
      // the above" opts out per-block (D17A). NOT serveShuffled: the student
      // screen keeps the authored order, because the answer is the choice id
      // and rearranging it there buys nothing.
      shuffled: ["choices"],
      shuffleLockedBy: "lockChoiceOrder"
    }
  },
  matching: {
    type: "matching",
    family: "auto_gradable",
    interactivity: "interactive",
    category: "question",
    numbered: "always",
    analyticsKey: "matching",
    sanitize: { strip: ["key", "solution", "hint"] },
    // A9/E3: conditional, and declared as such — the block drops its
    // unbreakability once its bank, or (since 2026-12-08, print stress #11)
    // its items, are all figures. See PrintSpec.breakInside.
    print: { breakInside: "avoid-unless-figures", treatment: "letter-bank" }
  },
  correspondence: {
    type: "correspondence",
    family: "auto_gradable",
    interactivity: "interactive",
    category: "question",
    numbered: "always",
    analyticsKey: "correspondence",
    sanitize: { strip: ["key", "solution"] },
    // Same conditional as matching, for the same reason: the banks drop
    // unbreakability once they hold figures.
    print: { breakInside: "avoid-unless-figures", treatment: "letter-bank" }
  },
  ordering: {
    type: "ordering",
    family: "auto_gradable",
    interactivity: "interactive",
    category: "question",
    numbered: "always",
    analyticsKey: "ordering",
    sanitize: {
      strip: ["solution", "hint"],
      // The authored items order IS the key — the server serves a shuffle
      // (stable per version + student so reloads don't reshuffle).
      serveShuffled: ["items"]
    },
    print: {
      breakInside: "avoid",
      treatment: "number-boxes",
      // The authored order is the answer, so paper must never show it. The
      // server already shuffles for students (serveShuffled above); teacher
      // print gets its own, because that path deliberately does not run the
      // per-student serve shuffle.
      shuffled: ["items"]
    }
  },
  number_line: {
    type: "number_line",
    family: "auto_gradable",
    interactivity: "interactive",
    category: "question",
    numbered: "always",
    analyticsKey: "number_line",
    variants: ["plot_point", "plot_interval"],
    sanitize: {
      // The widget needs handle count / family, which live in the key the
      // viewer never gets. Derived + whitelisted; see SanitizeSpec.
      deriveQuestionShape: true,
      strip: [
        "interaction.correctPoints",
        "interaction.tolerance",
        "interaction.correctInterval",
        "solution"
      ]
    },
    print: { breakInside: "avoid", treatment: "static-svg" }
  },
  data_plot: {
    type: "data_plot",
    family: "auto_gradable",
    // display variant resolves static via familyOf()
    interactivity: "interactive",
    category: "question",
    // display variant resolves content via categoryOf()
    numbered: "when_gradable",
    analyticsKey: "data_plot",
    variants: ["display", "build_dotplot", "build_histogram", "build_boxplot"],
    sanitize: {
      // The widget needs handle count / family, which live in the key the
      // viewer never gets. Derived + whitelisted; see SanitizeSpec.
      deriveQuestionShape: true,
      strip: ["solution", "interaction.tolerance"],
      derivableFromServed: "The data set is the working material the student builds the chart FROM, and the correct chart is computed from it \u2014 withholding the data would remove the task. Server-authoritative grading still gates verdicts; the leak tests whitelist `data` for this block explicitly."
    },
    // WAS a faithful oddity (absent from the baseline break-inside:avoid list,
    // unlike the graph and number-line canvases). FIXED by ruling S5-OV6 — a
    // chart split across a page boundary is unreadable.
    print: { breakInside: "avoid", treatment: "static-svg" }
  },
  learning_objectives: {
    type: "learning_objectives",
    family: "static",
    interactivity: "container",
    category: "content",
    numbered: "never",
    analyticsKey: "learning_objectives",
    sanitize: { strip: [] },
    // `auto` since 2026-12-08 (print stress test #11): a long list of goals
    // kept whole was pushed to a fresh page and split anyway; each ITEM stays
    // whole instead (viewer.css), and a list running onto the next page costs
    // a student nothing.
    print: { breakInside: "auto", treatment: "bordered-box" }
  },
  worked_example: {
    type: "worked_example",
    family: "static",
    interactivity: "container",
    category: "content",
    numbered: "never",
    analyticsKey: "worked_example",
    sanitize: { strip: [], childBlocks: ["content"] },
    print: { breakInside: "avoid", treatment: "bordered-box" }
  },
  faded_worked_example: {
    type: "faded_worked_example",
    // The box counts as ONE numbered problem; grading rides its child
    // fill_in_blank steps, each sanitized by its own entry via childBlocks.
    family: "auto_gradable",
    interactivity: "container",
    category: "scaffold",
    numbered: "always",
    analyticsKey: "faded_worked_example",
    sanitize: { strip: [], childBlocks: ["content"] },
    print: { breakInside: "avoid", treatment: "bordered-box" }
  },
  table: {
    type: "table",
    // DUAL-NATURED, resolved per instance rather than declared per type: a
    // table whose cells hold blanks is a question; a blankless one is a
    // stimulus (a rates chart to READ). familyOf()/categoryOf() route through
    // isGradeable, which answers from CONTENT — the math_block precedent, and
    // the reason there is no authored `interactive` flag to drift.
    family: "auto_gradable",
    interactivity: "interactive",
    category: "question",
    numbered: "when_gradable",
    analyticsKey: "table",
    // Cells are NOT blocks, so `childBlocks` would be a category error here.
    // The cell blanks are in-band content of THIS block: the deep strip walks
    // them unconditionally (it never stops at nested arrays), and this flag is
    // the declaration + the type projection that says so.
    sanitize: { strip: [] },
    print: { breakInside: "avoid", treatment: "data-table" }
  },
  self_explanation: {
    type: "self_explanation",
    family: "recorded",
    interactivity: "interactive",
    category: "question",
    numbered: "never",
    analyticsKey: "self_explanation",
    sanitize: { strip: [] },
    // WAS a faithful oddity: the baseline avoid rides the textarea, not the
    // block, so a long prompt could separate from its writing box. FIXED by
    // ruling S5-OV6 — a prompt on one page and its answer space on the next is
    // the same defect class as a split equation.
    print: { breakInside: "avoid", treatment: "writing-box" }
  },
  short_answer: {
    type: "short_answer",
    family: "recorded",
    interactivity: "interactive",
    category: "question",
    // WAS 'never' — a pre-paper-first choice. Ruling E7 (2026-08-19): a graded
    // question a teacher marks on paper needs a number, and the numbering walk
    // that already exists gives the scan arc its paper→block mapping for free.
    numbered: "always",
    analyticsKey: "short_answer",
    // Rubrics are teacher-side data — already correctly withheld from student
    // HTML today; the registry makes that a declared invariant.
    //
    // `answer` and `solution` joined it with the answer-key slice (ruling E2/E3)
    // and the ORDER OF EVENTS matters more than the list does: E3 declares the
    // anti-leak chain ONE INSEPARABLE UNIT — this strip entry, the leakFixture
    // sentinel row that observes it, the sanitize unit assertion, and the
    // schema-vs-registry completeness gate all land together. A strip entry
    // without its fixture row is a claim nothing checks (the "passing because
    // of what is absent" class), which is exactly how a key leaks quietly.
    sanitize: { strip: ["rubric", "answer", "solution"] },
    // Same former oddity as self_explanation, and fixed with it: the baseline
    // avoid rides the textarea, not the block, so a prompt could print on one
    // page with its answer space on the next. S5-OV6 named only the three
    // types its comments flagged; the author extended the ruling to the two
    // unnamed siblings of the same family rather than leave the defect in
    // place for them (the plot_ray/plot_segment lesson: audit the family).
    print: { breakInside: "avoid", treatment: "writing-box" }
  },
  essay: {
    type: "essay",
    family: "recorded",
    interactivity: "interactive",
    category: "question",
    // Numbered with short_answer — see the note there (ruling E7).
    numbered: "always",
    analyticsKey: "essay",
    // answer + solution ride the same anti-leak unit as short_answer's; E4's
    // parity ruling is what keeps these two lists identical.
    sanitize: { strip: ["rubric", "answer", "solution"] },
    // Extended with short_answer + self_explanation — see the note there.
    print: { breakInside: "avoid", treatment: "writing-box" }
  },
  // Phase 2.8 (media-submissions.md §3): a photo of the student's handwritten
  // working, graded by the teacher. The recorded family, like its two
  // siblings: a check records it and never judges it. Numbered with them (N6).
  // The same anti-leak unit (rubric, answer, solution), observed by the same
  // leakFixture row. On paper the paper IS the work, so it prints as the
  // prompt and a bordered work box (§8).
  photo_response: {
    type: "photo_response",
    family: "recorded",
    interactivity: "interactive",
    category: "question",
    numbered: "always",
    analyticsKey: "photo_response",
    sanitize: { strip: ["rubric", "answer", "solution"] },
    print: { breakInside: "avoid", treatment: "writing-box" }
  },
  graph_figure: {
    type: "graph_figure",
    family: "static",
    interactivity: "container",
    category: "content",
    numbered: "never",
    analyticsKey: "graph_figure",
    sanitize: { strip: [] },
    // `avoid` since 2026-12-07 (print stress test #8): its automatic "Not to
    // scale" caption sits BELOW the drawing and printed alone at the top of
    // the next page. A figure is capped well under a page, so keeping it
    // whole never forces a split.
    print: { breakInside: "avoid", treatment: "figure" }
  },
  // Y7 charts (y7-figures-and-charts.md D7): display-only, so nothing to
  // strip and nothing to grade. `avoid`: a chart cut in
  // two by a page boundary is unreadable (the S5-OV6 ruling for data_plot).
  // (graph_figure is `avoid` too since 2026-12-07.)
  chart: {
    type: "chart",
    family: "static",
    interactivity: "container",
    category: "content",
    numbered: "never",
    analyticsKey: "chart",
    sanitize: { strip: [] },
    print: { breakInside: "avoid", treatment: "figure" }
  },
  // D64 (video-pause-points.md): display-only. The URL and everything that
  // leads to it are removed for everyone; a separate server read hands the URL
  // over (VP-7), and recordedAgainst is a hash over answer keys. Nothing prints,
  // because the faded blocks are on the paper anyway (VP-9).
  video: {
    type: "video",
    family: "static",
    interactivity: "container",
    category: "content",
    numbered: "never",
    analyticsKey: "video",
    sanitize: { strip: ["url", "captions", "recordedAgainst"] },
    print: { breakInside: "auto", treatment: "off-paper" }
  }
};
var registeredBlockTypes = Object.keys(blockRegistry);

// packages/viewer/src/sanitize/promptCarriers.ts
var PROMPT_CARRIER_TYPES = /* @__PURE__ */ new Set([
  "math_inline",
  "math_block"
]);

// packages/viewer/src/sanitize/sanitize.ts
var SANITIZER_ALGO_REV = 9;
function fnv1a(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}
function computeSanitizerRev() {
  const specs = [...registeredBlockTypes].sort().map((type) => [type, blockRegistry[type].sanitize]);
  const material = JSON.stringify({
    algo: SANITIZER_ALGO_REV,
    blank: BLANK_SECRET_FIELDS,
    prompt: MATH_PROMPT_SECRET_FIELDS,
    specs
  });
  return `${SANITIZER_ALGO_REV}-${fnv1a(material)}`;
}
var SANITIZER_REV = computeSanitizerRev();
function applyStripPath(block, path) {
  const arrayIdx = path.indexOf("[].");
  if (arrayIdx !== -1) {
    const field = path.slice(0, arrayIdx);
    const sub = path.slice(arrayIdx + 3);
    const arr = block[field];
    if (Array.isArray(arr)) {
      for (const el of arr) {
        if (el !== null && typeof el === "object") {
          delete el[sub];
        }
      }
    }
    return;
  }
  const dotIdx = path.indexOf(".");
  if (dotIdx !== -1) {
    const parent = block[path.slice(0, dotIdx)];
    if (parent !== null && typeof parent === "object" && !Array.isArray(parent)) {
      delete parent[path.slice(dotIdx + 1)];
    }
    return;
  }
  delete block[path];
}
function stripBlankHints(value) {
  if (Array.isArray(value)) {
    for (const el of value) stripBlankHints(el);
    return;
  }
  if (value === null || typeof value !== "object") return;
  const obj = value;
  if (obj.type === "blank") delete obj.hint;
  for (const child of Object.values(obj)) stripBlankHints(child);
}
function stripInBandSecrets(value) {
  if (Array.isArray(value)) {
    for (const el of value) stripInBandSecrets(el);
    return;
  }
  if (value === null || typeof value !== "object") return;
  const obj = value;
  if (obj.type === "blank") {
    for (const field of BLANK_SECRET_FIELDS) delete obj[field];
  }
  if (obj.type === "text" && Array.isArray(obj.marks)) {
    obj.marks = obj.marks.filter(
      (m) => !(m && typeof m === "object" && m.type === "link" && !isHttpsHref(m.href))
    );
  }
  if (typeof obj.type === "string" && PROMPT_CARRIER_TYPES.has(obj.type) && Array.isArray(obj.prompts)) {
    for (const prompt of obj.prompts) {
      if (prompt !== null && typeof prompt === "object") {
        for (const field of MATH_PROMPT_SECRET_FIELDS) {
          delete prompt[field];
        }
      }
    }
  }
  for (const key of Object.keys(obj)) stripInBandSecrets(obj[key]);
}
var MAX_HANDLES = 24;
var KNOWN_FAMILIES = /* @__PURE__ */ new Set([
  "linear",
  "quadratic",
  "exponential",
  "logarithmic",
  "vertical",
  "absolute",
  "sqrt",
  "cubic",
  "quartic"
]);
function safeCount(value) {
  return typeof value === "number" && Number.isInteger(value) && value > 0 && value <= MAX_HANDLES ? value : void 0;
}
function safeFamily(value) {
  return typeof value === "string" && KNOWN_FAMILIES.has(value) ? value : void 0;
}
function deriveQuestionShape(block) {
  const interaction = block.interaction;
  const kind = typeof interaction?.type === "string" ? interaction.type : null;
  if (!kind || kind === "display") return void 0;
  const shape = {};
  const points = interaction?.correctPoints;
  if (Array.isArray(points)) {
    const count = safeCount(points.length);
    if (count !== void 0) shape.handleCount = count;
  }
  const models = interaction?.models;
  if (Array.isArray(models) && models.length > 0) {
    const family = safeFamily(
      models[0]?.family
    );
    if (family !== void 0) shape.family = family;
  }
  const inequalities = interaction?.inequalities;
  if (Array.isArray(inequalities) && inequalities.length > 0) {
    const boundary = inequalities[0]?.boundary;
    const family = safeFamily(boundary?.family);
    if (family !== void 0) shape.family = family;
  }
  const partSources = kind === "plot_function" && Array.isArray(models) ? models : kind === "graph_inequality" && Array.isArray(inequalities) ? inequalities.map(
    (q) => q?.boundary
  ) : [];
  if (partSources.length > 1 && safeCount(partSources.length) !== void 0) {
    shape.partFamilies = partSources.map(
      (m) => safeFamily(m?.family) ?? "linear"
    );
  }
  const domain0 = kind === "plot_function" && Array.isArray(models) && models.length === 1 ? interaction?.domains?.[0] : void 0;
  if (domain0 !== null && typeof domain0 === "object") {
    const d = domain0;
    const min = typeof d.min === "number" && Number.isFinite(d.min);
    const max = typeof d.max === "number" && Number.isFinite(d.max);
    if (min || max) {
      shape.domain = { ...min ? { min: true } : {}, ...max ? { max: true } : {} };
    }
  }
  const regions = interaction?.regions;
  if (Array.isArray(regions) && regions.length > 0) {
    const vertices = regions[0]?.correctVertices;
    if (Array.isArray(vertices)) {
      const count = safeCount(vertices.length);
      if (count !== void 0) shape.vertexCount = count;
    }
  }
  return Object.keys(shape).length > 0 ? shape : void 0;
}
function sanitizeBlockMut(block) {
  const type = block.type;
  const entry = typeof type === "string" && type in blockRegistry ? blockRegistry[type] : void 0;
  if (!entry) {
    throw new Error(`sanitize: unknown block type ${String(type)}`);
  }
  const shape = entry.sanitize.deriveQuestionShape ? deriveQuestionShape(block) : void 0;
  for (const path of entry.sanitize.strip) applyStripPath(block, path);
  if (shape) block.questionShape = shape;
  for (const field of entry.sanitize.childBlocks ?? []) {
    const children = block[field];
    if (Array.isArray(children)) {
      for (const child of children) {
        if (child !== null && typeof child === "object") {
          sanitizeBlockMut(child);
        }
      }
    }
  }
  stripInBandSecrets(block);
}
function sanitizeInlineContent(nodes) {
  const clone3 = structuredClone(nodes);
  stripInBandSecrets(clone3);
  return clone3;
}
function isEmptyImage(block) {
  if (block === null || typeof block !== "object") return false;
  const b = block;
  return b.type === "image" && typeof b.src === "string" && b.src.trim() === "";
}
function dropEmptyImages(blocks) {
  const kept = blocks.filter((b) => !isEmptyImage(b));
  for (const block of kept) {
    const content = block?.content;
    const type = block?.type;
    if ((type === "worked_example" || type === "faded_worked_example") && Array.isArray(content)) {
      block.content = content.filter((c) => !isEmptyImage(c));
    }
  }
  return kept;
}
function sanitizeActivityDocument(doc) {
  const clone3 = structuredClone(doc);
  for (const section of clone3.sections) {
    for (const row of section.rows) {
      for (const column of row.columns) {
        column.blocks = dropEmptyImages(column.blocks);
        for (const block of column.blocks) {
          if (block !== null && typeof block === "object") {
            sanitizeBlockMut(block);
          }
        }
      }
    }
    const dol = section.dol;
    if (dol !== void 0 && dol !== null) stripBlankHints(section.rows);
  }
  const panel = clone3.referencePanel;
  if (panel !== null && typeof panel === "object") {
    const rawPanelBlocks = panel.blocks;
    const panelBlocks = Array.isArray(rawPanelBlocks) ? dropEmptyImages(rawPanelBlocks) : rawPanelBlocks;
    if (Array.isArray(panelBlocks)) {
      panel.blocks = panelBlocks;
      for (const block of panelBlocks) {
        if (block !== null && typeof block === "object") {
          sanitizeBlockMut(block);
        }
      }
    }
  }
  delete clone3.teacherGuide;
  stripInBandSecrets(clone3);
  return clone3;
}

// packages/graph-kit/src/solve.ts
var SAMPLE_XS = [-4, -2.5, -1, -0.5, 0, 0.5, 1, 2, 3.5, 5];
var POSITIVE_XS = [0.25, 0.5, 1, 2, 3, 4.5, 6, 8];
var round6 = (n) => Math.round(n * 1e6) / 1e6;
function solveForY(g) {
  let involvesY = false;
  for (const x of SAMPLE_XS) {
    const g0 = g(x, 0);
    const g1 = g(x, 1);
    if (Number.isFinite(g0) && Number.isFinite(g1) && Math.abs(g1 - g0) > 1e-9) {
      involvesY = true;
      break;
    }
  }
  if (!involvesY) {
    const h = (x) => g(x, 0);
    const h0 = h(0);
    const h1 = h(1);
    const h2 = h(2);
    if (![h0, h1, h2].every(Number.isFinite)) {
      return { kind: "error", message: "That equation can't be read" };
    }
    const slope = h1 - h0;
    if (Math.abs(h2 - h1 - slope) > 1e-9 || Math.abs(slope) < 1e-12) {
      return { kind: "error", message: "That equation doesn't describe a line or curve" };
    }
    return { kind: "vertical", x: round6(-h0 / slope) };
  }
  for (const x of [-1, 0, 1, 2]) {
    const g0 = g(x, 0);
    const g1 = g(x, 1);
    const g2 = g(x, 2);
    if ([g0, g1, g2].every(Number.isFinite) && Math.abs(g2 - g1 - (g1 - g0)) > 1e-9) {
      return { kind: "error", message: "Equations must be solvable for y (linear in y)" };
    }
  }
  return {
    kind: "fn",
    fn: (x) => {
      const g0 = g(x, 0);
      const gy = g(x, 1) - g0;
      return Math.abs(gy) < 1e-12 ? NaN : -g0 / gy;
    }
  };
}
var wantsPositive = (op) => op === ">" || op === ">=";
function curveSide(g, fn, op) {
  const x0 = Number.isFinite(fn(1)) ? 1 : 2;
  const probe = g(x0, fn(x0) + 1);
  return probe > 0 === wantsPositive(op) ? "above" : "below";
}
function verticalSide(g, k, op) {
  const probe = g(k + 1, 0);
  return probe > 0 === wantsPositive(op) ? "right" : "left";
}
function extractDomain(s) {
  const m = /^(.*?)(?:,)?\s+f\s*o\s*r\s+(.+)$/i.exec(s) ?? /^(.*?)\s*\{\s*([^{}]+?)\s*\}\s*$/.exec(s);
  if (!m) return { rest: s };
  const clause = (m[2] ?? "").trim();
  const rest = (m[1] ?? "").trim();
  const domain = {};
  const two = /^(-?\d+(?:\.\d+)?)\s*(<=|<)\s*x\s*(<=|<)\s*(-?\d+(?:\.\d+)?)$/.exec(clause);
  if (two) {
    domain.min = Number(two[1]);
    domain.minClosed = two[2] === "<=";
    domain.max = Number(two[4]);
    domain.maxClosed = two[3] === "<=";
    return { rest, domain };
  }
  const one = /^(?:x\s*(>=|>|<=|<)\s*(-?\d+(?:\.\d+)?)|(-?\d+(?:\.\d+)?)\s*(>=|>|<=|<)\s*x)$/.exec(clause);
  if (one) {
    const op = one[1] ?? flipOp(one[4] ?? "");
    const val = Number(one[2] ?? one[3]);
    if (op === ">=" || op === ">") {
      domain.min = val;
      domain.minClosed = op === ">=";
    } else {
      domain.max = val;
      domain.maxClosed = op === "<=";
    }
    return { rest, domain };
  }
  return { rest: s };
}
function flipOp(op) {
  switch (op) {
    case ">":
      return "<";
    case "<":
      return ">";
    case ">=":
      return "<=";
    case "<=":
      return ">=";
    default:
      return op;
  }
}

// node_modules/.pnpm/@babel+runtime@7.29.7/node_modules/@babel/runtime/helpers/esm/extends.js
function _extends() {
  return _extends = Object.assign ? Object.assign.bind() : function(n) {
    for (var e = 1; e < arguments.length; e++) {
      var t = arguments[e];
      for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]);
    }
    return n;
  }, _extends.apply(null, arguments);
}

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/core/config.js
var DEFAULT_CONFIG = {
  // minimum relative difference between two compared values,
  // used by all comparison functions
  relTol: 1e-12,
  // minimum absolute difference between two compared values,
  // used by all comparison functions
  absTol: 1e-15,
  // type of default matrix output. Choose 'matrix' (default) or 'array'
  matrix: "Matrix",
  // type of default number output. Choose 'number' (default) 'BigNumber', 'bigint', or 'Fraction'
  number: "number",
  // type of fallback used for config { number: 'bigint' } when a value cannot be represented
  // in the configured numeric type. Choose 'number' (default) or 'BigNumber'.
  numberFallback: "number",
  // number of significant digits in BigNumbers
  precision: 64,
  // predictable output type of functions. When true, output type depends only
  // on the input types. When false (default), output type can vary depending
  // on input values. For example `math.sqrt(-4)` returns `complex('2i')` when
  // predictable is false, and returns `NaN` when true.
  predictable: false,
  // random seed for seeded pseudo random number generation
  // null = randomly seed
  randomSeed: null,
  // legacy behavior for matrix subset. When true, the subset function
  // returns a matrix or array with the same size as the index (except for scalars).
  // When false, it returns a matrix or array with a size depending on the type of index.
  legacySubset: false
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/utils/customs.js
function getSafeProperty(object2, prop) {
  if (isSafeObjectProperty(object2, prop) || isSafeArrayProperty(object2, prop)) {
    return object2[prop];
  }
  if (isSafeMethod(object2, prop)) {
    throw new Error('Cannot access method "'.concat(prop, '" as a property'));
  }
  if (object2 === null || object2 === void 0) {
    throw new TypeError('Cannot access property "'.concat(prop, '": object is ').concat(object2));
  }
  throw new Error('No access to property "' + prop + '"');
}
function setSafeProperty(object2, prop, value) {
  if (isSafeObjectProperty(object2, prop) || isSafeArrayProperty(object2, prop)) {
    object2[prop] = value;
    return value;
  }
  throw new Error('No access to property "'.concat(prop, '"'));
}
function isSafeObjectProperty(object2, prop) {
  if (!isPlainObject2(object2)) {
    return false;
  }
  return !(prop in Object.prototype);
}
function isSafeArrayProperty(array2, prop) {
  if (!Array.isArray(array2)) {
    return false;
  }
  return typeof prop === "number" || typeof prop === "string" && isInteger(prop) || prop === "length";
}
function isInteger(prop) {
  return /^\d+$/.test(prop);
}
function getSafeMethod(object2, method) {
  if (!isSafeMethod(object2, method)) {
    throw new Error('No access to method "' + method + '"');
  }
  return object2[method];
}
function isSafeMethod(object2, method) {
  if (object2 === null || object2 === void 0 || typeof object2[method] !== "function") {
    return false;
  }
  if (hasOwnProperty(object2, method) && Object.getPrototypeOf && method in Object.getPrototypeOf(object2)) {
    return false;
  }
  if (safeNativeMethods.has(method)) {
    return true;
  }
  if (method in Object.prototype) {
    return false;
  }
  if (method in Function.prototype) {
    return false;
  }
  return true;
}
function isPlainObject2(object2) {
  return typeof object2 === "object" && object2 && object2.constructor === Object;
}
var safeNativeMethods = /* @__PURE__ */ new Set(["toString", "valueOf", "toLocaleString"]);

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/utils/map.js
var ObjectWrappingMap = class {
  constructor(object2) {
    this.wrappedObject = object2;
    this[Symbol.iterator] = this.entries;
  }
  keys() {
    return Object.keys(this.wrappedObject).filter((key) => this.has(key)).values();
  }
  get(key) {
    return getSafeProperty(this.wrappedObject, key);
  }
  set(key, value) {
    setSafeProperty(this.wrappedObject, key, value);
    return this;
  }
  has(key) {
    return isSafeObjectProperty(this.wrappedObject, key) && key in this.wrappedObject;
  }
  entries() {
    return mapIterator(this.keys(), (key) => [key, this.get(key)]);
  }
  forEach(callback) {
    for (var key of this.keys()) {
      callback(this.get(key), key, this);
    }
  }
  delete(key) {
    if (isSafeObjectProperty(this.wrappedObject, key)) {
      delete this.wrappedObject[key];
    }
  }
  clear() {
    for (var key of this.keys()) {
      this.delete(key);
    }
  }
  get size() {
    return Object.keys(this.wrappedObject).length;
  }
};
var PartitionedMap = class {
  /**
   * @param {Map} a
   * @param {Map} b
   * @param {Set} bKeys
   */
  constructor(a, b, bKeys) {
    this.a = a;
    this.b = b;
    this.bKeys = bKeys;
    this[Symbol.iterator] = this.entries;
  }
  get(key) {
    return this.bKeys.has(key) ? this.b.get(key) : this.a.get(key);
  }
  set(key, value) {
    if (this.bKeys.has(key)) {
      this.b.set(key, value);
    } else {
      this.a.set(key, value);
    }
    return this;
  }
  has(key) {
    return this.b.has(key) || this.a.has(key);
  }
  keys() {
    return (/* @__PURE__ */ new Set([...this.a.keys(), ...this.b.keys()]))[Symbol.iterator]();
  }
  entries() {
    return mapIterator(this.keys(), (key) => [key, this.get(key)]);
  }
  forEach(callback) {
    for (var key of this.keys()) {
      callback(this.get(key), key, this);
    }
  }
  delete(key) {
    return this.bKeys.has(key) ? this.b.delete(key) : this.a.delete(key);
  }
  clear() {
    this.a.clear();
    this.b.clear();
  }
  get size() {
    return [...this.keys()].length;
  }
};
function mapIterator(it, callback) {
  return {
    next: () => {
      var n = it.next();
      return n.done ? n : {
        value: callback(n.value),
        done: false
      };
    }
  };
}
function createEmptyMap() {
  return /* @__PURE__ */ new Map();
}
function createMap(mapOrObject) {
  if (!mapOrObject) {
    return createEmptyMap();
  }
  if (isMap(mapOrObject)) {
    return mapOrObject;
  }
  if (isObject2(mapOrObject)) {
    return new ObjectWrappingMap(mapOrObject);
  }
  throw new Error("createMap can create maps from objects or Maps");
}

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/utils/is.js
function isNumber(x) {
  return typeof x === "number";
}
function isBigNumber(x) {
  if (!x || typeof x !== "object" || typeof x.constructor !== "function") {
    return false;
  }
  if (x.isBigNumber === true && typeof x.constructor.prototype === "object" && x.constructor.prototype.isBigNumber === true) {
    return true;
  }
  if (typeof x.constructor.isDecimal === "function" && x.constructor.isDecimal(x) === true) {
    return true;
  }
  return false;
}
function isBigInt(x) {
  return typeof x === "bigint";
}
function isComplex(x) {
  return x && typeof x === "object" && Object.getPrototypeOf(x).isComplex === true || false;
}
function isFraction(x) {
  return x && typeof x === "object" && Object.getPrototypeOf(x).isFraction === true || false;
}
function isUnit(x) {
  return x && x.constructor.prototype.isUnit === true || false;
}
function isString(x) {
  return typeof x === "string";
}
var isArray = Array.isArray;
function isMatrix(x) {
  return x && x.constructor.prototype.isMatrix === true || false;
}
function isCollection(x) {
  return Array.isArray(x) || isMatrix(x);
}
function isDenseMatrix(x) {
  return x && x.isDenseMatrix && x.constructor.prototype.isMatrix === true || false;
}
function isSparseMatrix(x) {
  return x && x.isSparseMatrix && x.constructor.prototype.isMatrix === true || false;
}
function isRange(x) {
  return x && x.constructor.prototype.isRange === true || false;
}
function isIndex(x) {
  return x && x.constructor.prototype.isIndex === true || false;
}
function isBoolean(x) {
  return typeof x === "boolean";
}
function isResultSet(x) {
  return x && x.constructor.prototype.isResultSet === true || false;
}
function isHelp(x) {
  return x && x.constructor.prototype.isHelp === true || false;
}
function isFunction(x) {
  return typeof x === "function";
}
function isDate(x) {
  return x instanceof Date;
}
function isRegExp(x) {
  return x instanceof RegExp;
}
function isObject2(x) {
  return !!(x && typeof x === "object" && x.constructor === Object && !isComplex(x) && !isFraction(x));
}
function isMap(object2) {
  if (!object2) {
    return false;
  }
  return object2 instanceof Map || object2 instanceof ObjectWrappingMap || typeof object2.set === "function" && typeof object2.get === "function" && typeof object2.keys === "function" && typeof object2.has === "function";
}
function isPartitionedMap(object2) {
  return isMap(object2) && isMap(object2.a) && isMap(object2.b);
}
function isObjectWrappingMap(object2) {
  return isMap(object2) && isObject2(object2.wrappedObject);
}
function isNull(x) {
  return x === null;
}
function isUndefined(x) {
  return x === void 0;
}
function isAccessorNode(x) {
  return x && x.isAccessorNode === true && x.constructor.prototype.isNode === true || false;
}
function isArrayNode(x) {
  return x && x.isArrayNode === true && x.constructor.prototype.isNode === true || false;
}
function isAssignmentNode(x) {
  return x && x.isAssignmentNode === true && x.constructor.prototype.isNode === true || false;
}
function isBlockNode(x) {
  return x && x.isBlockNode === true && x.constructor.prototype.isNode === true || false;
}
function isConditionalNode(x) {
  return x && x.isConditionalNode === true && x.constructor.prototype.isNode === true || false;
}
function isConstantNode(x) {
  return x && x.isConstantNode === true && x.constructor.prototype.isNode === true || false;
}
function rule2Node(node) {
  return isConstantNode(node) || isOperatorNode(node) && node.args.length === 1 && isConstantNode(node.args[0]) && "-+~".includes(node.op);
}
function isFunctionAssignmentNode(x) {
  return x && x.isFunctionAssignmentNode === true && x.constructor.prototype.isNode === true || false;
}
function isFunctionNode(x) {
  return x && x.isFunctionNode === true && x.constructor.prototype.isNode === true || false;
}
function isIndexNode(x) {
  return x && x.isIndexNode === true && x.constructor.prototype.isNode === true || false;
}
function isNode(x) {
  return x && x.isNode === true && x.constructor.prototype.isNode === true || false;
}
function isObjectNode(x) {
  return x && x.isObjectNode === true && x.constructor.prototype.isNode === true || false;
}
function isOperatorNode(x) {
  return x && x.isOperatorNode === true && x.constructor.prototype.isNode === true || false;
}
function isParenthesisNode(x) {
  return x && x.isParenthesisNode === true && x.constructor.prototype.isNode === true || false;
}
function isRangeNode(x) {
  return x && x.isRangeNode === true && x.constructor.prototype.isNode === true || false;
}
function isRelationalNode(x) {
  return x && x.isRelationalNode === true && x.constructor.prototype.isNode === true || false;
}
function isSymbolNode(x) {
  return x && x.isSymbolNode === true && x.constructor.prototype.isNode === true || false;
}
function isChain(x) {
  return x && x.constructor.prototype.isChain === true || false;
}
function typeOf(x) {
  var t = typeof x;
  if (t === "object") {
    if (x === null) return "null";
    if (isBigNumber(x)) return "BigNumber";
    if (x.constructor && x.constructor.name) return x.constructor.name;
    return "Object";
  }
  return t;
}

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/utils/object.js
function clone2(x) {
  var type = typeof x;
  if (type === "number" || type === "bigint" || type === "string" || type === "boolean" || x === null || x === void 0) {
    return x;
  }
  if (typeof x.clone === "function") {
    return x.clone();
  }
  if (Array.isArray(x)) {
    return x.map(function(value) {
      return clone2(value);
    });
  }
  if (x instanceof Date) return new Date(x.valueOf());
  if (isBigNumber(x)) return x;
  if (isObject2(x)) {
    return mapObject(x, clone2);
  }
  if (type === "function") {
    return x;
  }
  throw new TypeError("Cannot clone: unknown type of value (value: ".concat(x, ")"));
}
function mapObject(object2, callback) {
  var clone3 = {};
  for (var key in object2) {
    if (hasOwnProperty(object2, key)) {
      clone3[key] = callback(object2[key]);
    }
  }
  return clone3;
}
function deepExtend(a, b) {
  if (Array.isArray(b)) {
    throw new TypeError("Arrays are not supported by deepExtend");
  }
  for (var prop in b) {
    if (hasOwnProperty(b, prop) && !(prop in Object.prototype) && !(prop in Function.prototype)) {
      if (b[prop] && b[prop].constructor === Object) {
        if (a[prop] === void 0) {
          a[prop] = {};
        }
        if (a[prop] && a[prop].constructor === Object) {
          deepExtend(a[prop], b[prop]);
        } else {
          a[prop] = b[prop];
        }
      } else if (Array.isArray(b[prop])) {
        throw new TypeError("Arrays are not supported by deepExtend");
      } else {
        a[prop] = b[prop];
      }
    }
  }
  return a;
}
function deepStrictEqual(a, b) {
  var prop, i, len;
  if (Array.isArray(a)) {
    if (!Array.isArray(b)) {
      return false;
    }
    if (a.length !== b.length) {
      return false;
    }
    for (i = 0, len = a.length; i < len; i++) {
      if (!deepStrictEqual(a[i], b[i])) {
        return false;
      }
    }
    return true;
  } else if (typeof a === "function") {
    return a === b;
  } else if (a instanceof Object) {
    if (Array.isArray(b) || !(b instanceof Object)) {
      return false;
    }
    for (prop in a) {
      if (!(prop in b) || !deepStrictEqual(a[prop], b[prop])) {
        return false;
      }
    }
    for (prop in b) {
      if (!(prop in a)) {
        return false;
      }
    }
    return true;
  } else {
    return a === b;
  }
}
function deepFlatten(nestedObject) {
  var flattenedObject = {};
  _deepFlatten(nestedObject, flattenedObject);
  return flattenedObject;
}
function _deepFlatten(nestedObject, flattenedObject) {
  for (var prop in nestedObject) {
    if (hasOwnProperty(nestedObject, prop)) {
      var value = nestedObject[prop];
      if (typeof value === "object" && value !== null) {
        _deepFlatten(value, flattenedObject);
      } else {
        flattenedObject[prop] = value;
      }
    }
  }
}
function lazy(object2, prop, valueResolver) {
  var _uninitialized = true;
  var _value;
  Object.defineProperty(object2, prop, {
    get: function get() {
      if (_uninitialized) {
        _value = valueResolver();
        _uninitialized = false;
      }
      return _value;
    },
    set: function set(value) {
      _value = value;
      _uninitialized = false;
    },
    configurable: true,
    enumerable: true
  });
}
function hasOwnProperty(object2, property) {
  return object2 && Object.hasOwnProperty.call(object2, property);
}
function isLegacyFactory(object2) {
  return object2 && typeof object2.factory === "function";
}
function pickShallow(object2, properties2) {
  var copy = {};
  for (var i = 0; i < properties2.length; i++) {
    var key = properties2[i];
    var value = object2[key];
    if (value !== void 0) {
      copy[key] = value;
    }
  }
  return copy;
}

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/core/function/config.js
var MATRIX_OPTIONS = ["Matrix", "Array"];
var NUMBER_OPTIONS = ["number", "BigNumber", "bigint", "Fraction"];
function configFactory(config2, emit) {
  function _config(options) {
    if (options) {
      if (options.epsilon !== void 0) {
        console.warn('Warning: The configuration option "epsilon" is deprecated. Use "relTol" and "absTol" instead.');
        var optionsFix = clone2(options);
        optionsFix.relTol = options.epsilon;
        optionsFix.absTol = options.epsilon * 1e-3;
        delete optionsFix.epsilon;
        return _config(optionsFix);
      }
      if (options.legacySubset === true) {
        console.warn('Warning: The configuration option "legacySubset" is for compatibility only and might be deprecated in the future.');
      }
      var prev = clone2(config2);
      validateOption(options, "matrix", MATRIX_OPTIONS);
      validateOption(options, "number", NUMBER_OPTIONS);
      deepExtend(config2, options);
      var curr = clone2(config2);
      var changes = clone2(options);
      emit("config", curr, prev, changes);
      return curr;
    } else {
      return clone2(config2);
    }
  }
  _config.MATRIX_OPTIONS = MATRIX_OPTIONS;
  _config.NUMBER_OPTIONS = NUMBER_OPTIONS;
  Object.keys(DEFAULT_CONFIG).forEach((key) => {
    Object.defineProperty(_config, key, {
      get: () => config2[key],
      enumerable: true,
      configurable: true
    });
  });
  return _config;
}
function validateOption(options, name25, values) {
  if (options[name25] !== void 0 && !values.includes(options[name25])) {
    console.warn('Warning: Unknown value "' + options[name25] + '" for configuration option "' + name25 + '". Available options: ' + values.map((value) => JSON.stringify(value)).join(", ") + ".");
  }
}

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/utils/number.js
function isInteger2(value) {
  if (typeof value === "boolean") {
    return true;
  }
  return Number.isFinite(value) ? value === Math.round(value) : false;
}
function safeNumberType(numberStr, config2) {
  if (config2.number === "bigint") {
    try {
      BigInt(numberStr);
    } catch (_unused) {
      return config2.numberFallback;
    }
  }
  return config2.number;
}
var sign = Math.sign || function(x) {
  if (x > 0) {
    return 1;
  } else if (x < 0) {
    return -1;
  } else {
    return 0;
  }
};
var log2 = Math.log2 || function log22(x) {
  return Math.log(x) / Math.LN2;
};
var log10 = Math.log10 || function log102(x) {
  return Math.log(x) / Math.LN10;
};
var log1p = Math.log1p || function(x) {
  return Math.log(x + 1);
};
var cbrt = Math.cbrt || function cbrt2(x) {
  if (x === 0) {
    return x;
  }
  var negate2 = x < 0;
  var result;
  if (negate2) {
    x = -x;
  }
  if (Number.isFinite(x)) {
    result = Math.exp(Math.log(x) / 3);
    result = (x / (result * result) + 2 * result) / 3;
  } else {
    result = x;
  }
  return negate2 ? -result : result;
};
var expm1 = Math.expm1 || function expm12(x) {
  return x >= 2e-4 || x <= -2e-4 ? Math.exp(x) - 1 : x + x * x / 2 + x * x * x / 6;
};
function formatNumberToBase(n, base, size) {
  var prefixes = {
    2: "0b",
    8: "0o",
    16: "0x"
  };
  var prefix = prefixes[base];
  var suffix = "";
  if (size) {
    if (size < 1) {
      throw new Error("size must be in greater than 0");
    }
    if (!isInteger2(size)) {
      throw new Error("size must be an integer");
    }
    if (n > 2 ** (size - 1) - 1 || n < -(2 ** (size - 1))) {
      throw new Error("Value must be in range [-2^".concat(size - 1, ", 2^").concat(size - 1, "-1]"));
    }
    if (!isInteger2(n)) {
      throw new Error("Value must be an integer");
    }
    if (n < 0) {
      n = n + 2 ** size;
    }
    suffix = "i".concat(size);
  }
  var sign2 = "";
  if (n < 0) {
    n = -n;
    sign2 = "-";
  }
  return "".concat(sign2).concat(prefix).concat(n.toString(base)).concat(suffix);
}
function format(value, options) {
  if (typeof options === "function") {
    return options(value);
  }
  if (value === Infinity) {
    return "Infinity";
  } else if (value === -Infinity) {
    return "-Infinity";
  } else if (isNaN(value)) {
    return "NaN";
  }
  var {
    notation,
    precision,
    wordSize
  } = normalizeFormatOptions(options);
  switch (notation) {
    case "fixed":
      return toFixed(value, precision);
    case "exponential":
      return toExponential(value, precision);
    case "engineering":
      return toEngineering(value, precision);
    case "bin":
      return formatNumberToBase(value, 2, wordSize);
    case "oct":
      return formatNumberToBase(value, 8, wordSize);
    case "hex":
      return formatNumberToBase(value, 16, wordSize);
    case "auto":
      return toPrecision(value, precision, options).replace(/((\.\d*?)(0+))($|e)/, function() {
        var digits2 = arguments[2];
        var e = arguments[4];
        return digits2 !== "." ? digits2 + e : e;
      });
    default:
      throw new Error('Unknown notation "' + notation + '". Choose "auto", "exponential", "fixed", "bin", "oct", or "hex.');
  }
}
function normalizeFormatOptions(options) {
  var notation = "auto";
  var precision;
  var wordSize;
  if (options !== void 0) {
    if (isNumber(options)) {
      precision = options;
    } else if (isBigNumber(options)) {
      precision = options.toNumber();
    } else if (isObject2(options)) {
      if (options.precision !== void 0) {
        precision = _toNumberOrThrow(options.precision, () => {
          throw new Error('Option "precision" must be a number or BigNumber');
        });
      }
      if (options.wordSize !== void 0) {
        wordSize = _toNumberOrThrow(options.wordSize, () => {
          throw new Error('Option "wordSize" must be a number or BigNumber');
        });
      }
      if (options.notation) {
        notation = options.notation;
      }
    } else {
      throw new Error("Unsupported type of options, number, BigNumber, or object expected");
    }
  }
  return {
    notation,
    precision,
    wordSize
  };
}
function splitNumber(value) {
  var match = String(value).toLowerCase().match(/^(-?)(\d+\.?\d*)(e([+-]?\d+))?$/);
  if (!match) {
    throw new SyntaxError("Invalid number " + value);
  }
  var sign2 = match[1];
  var digits2 = match[2];
  var exponent = parseFloat(match[4] || "0");
  var dot = digits2.indexOf(".");
  exponent += dot !== -1 ? dot - 1 : digits2.length - 1;
  var coefficients = digits2.replace(".", "").replace(/^0*/, function(zeros2) {
    exponent -= zeros2.length;
    return "";
  }).replace(/0*$/, "").split("").map(function(d) {
    return parseInt(d);
  });
  if (coefficients.length === 0) {
    coefficients.push(0);
    exponent++;
  }
  return {
    sign: sign2,
    coefficients,
    exponent
  };
}
function toEngineering(value, precision) {
  if (isNaN(value) || !Number.isFinite(value)) {
    return String(value);
  }
  var split = splitNumber(value);
  var rounded = roundDigits(split, precision);
  var e = rounded.exponent;
  var c = rounded.coefficients;
  var newExp = e % 3 === 0 ? e : e < 0 ? e - 3 - e % 3 : e - e % 3;
  if (isNumber(precision)) {
    while (precision > c.length || e - newExp + 1 > c.length) {
      c.push(0);
    }
  } else {
    var missingZeros = Math.abs(e - newExp) - (c.length - 1);
    for (var i = 0; i < missingZeros; i++) {
      c.push(0);
    }
  }
  var expDiff = Math.abs(e - newExp);
  var decimalIdx = 1;
  while (expDiff > 0) {
    decimalIdx++;
    expDiff--;
  }
  var decimals = c.slice(decimalIdx).join("");
  var decimalVal = isNumber(precision) && decimals.length || decimals.match(/[1-9]/) ? "." + decimals : "";
  var str = c.slice(0, decimalIdx).join("") + decimalVal + "e" + (e >= 0 ? "+" : "") + newExp.toString();
  return rounded.sign + str;
}
function toFixed(value, precision) {
  if (isNaN(value) || !Number.isFinite(value)) {
    return String(value);
  }
  var splitValue = splitNumber(value);
  var rounded = typeof precision === "number" ? roundDigits(splitValue, splitValue.exponent + 1 + precision) : splitValue;
  var c = rounded.coefficients;
  var p = rounded.exponent + 1;
  var pp = p + (precision || 0);
  if (c.length < pp) {
    c = c.concat(zeros(pp - c.length));
  }
  if (p < 0) {
    c = zeros(-p + 1).concat(c);
    p = 1;
  }
  if (p < c.length) {
    c.splice(p, 0, p === 0 ? "0." : ".");
  }
  return rounded.sign + c.join("");
}
function toExponential(value, precision) {
  if (isNaN(value) || !Number.isFinite(Number(value))) {
    return String(value);
  }
  var split = splitNumber(value);
  var rounded = precision ? roundDigits(split, precision) : split;
  var c = rounded.coefficients;
  var e = rounded.exponent;
  if (c.length < precision) {
    c = c.concat(zeros(precision - c.length));
  }
  var first = c.shift();
  return rounded.sign + first + (c.length > 0 ? "." + c.join("") : "") + "e" + (e >= 0 ? "+" : "") + e;
}
function toPrecision(value, precision, options) {
  if (isNaN(value) || !Number.isFinite(value)) {
    return String(value);
  }
  var lowerExp = _toNumberOrDefault(options === null || options === void 0 ? void 0 : options.lowerExp, -3);
  var upperExp = _toNumberOrDefault(options === null || options === void 0 ? void 0 : options.upperExp, 5);
  var split = splitNumber(value);
  var rounded = precision ? roundDigits(split, precision) : split;
  if (rounded.exponent < lowerExp || rounded.exponent >= upperExp) {
    return toExponential(value, precision);
  } else {
    var c = rounded.coefficients;
    var e = rounded.exponent;
    if (c.length < precision) {
      c = c.concat(zeros(precision - c.length));
    }
    c = c.concat(zeros(e - c.length + 1 + (c.length < precision ? precision - c.length : 0)));
    c = zeros(-e).concat(c);
    var dot = e > 0 ? e : 0;
    if (dot < c.length - 1) {
      c.splice(dot + 1, 0, ".");
    }
    return rounded.sign + c.join("");
  }
}
function roundDigits(split, precision) {
  var rounded = {
    sign: split.sign,
    coefficients: split.coefficients,
    exponent: split.exponent
  };
  var c = rounded.coefficients;
  while (precision <= 0) {
    c.unshift(0);
    rounded.exponent++;
    precision++;
  }
  if (c.length > precision) {
    var removed = c.splice(precision, c.length - precision);
    if (removed[0] >= 5) {
      var i = precision - 1;
      c[i]++;
      while (c[i] === 10) {
        c.pop();
        if (i === 0) {
          c.unshift(0);
          rounded.exponent++;
          i++;
        }
        i--;
        c[i]++;
      }
    }
  }
  return rounded;
}
function zeros(length) {
  var arr = [];
  for (var i = 0; i < length; i++) {
    arr.push(0);
  }
  return arr;
}
function digits(value) {
  return value.toExponential().replace(/e.*$/, "").replace(/^0\.?0*|\./, "").length;
}
function _toNumberOrThrow(value, onError) {
  if (isNumber(value)) {
    return value;
  } else if (isBigNumber(value)) {
    return value.toNumber();
  } else {
    onError();
  }
}
function _toNumberOrDefault(value, defaultValue) {
  if (isNumber(value)) {
    return value;
  } else if (isBigNumber(value)) {
    return value.toNumber();
  } else {
    return defaultValue;
  }
}

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/plain/number/arithmetic.js
var n1 = "number";
var n2 = "number, number";
function absNumber(a) {
  return Math.abs(a);
}
absNumber.signature = n1;
function addNumber(a, b) {
  return a + b;
}
addNumber.signature = n2;
function subtractNumber(a, b) {
  return a - b;
}
subtractNumber.signature = n2;
function multiplyNumber(a, b) {
  return a * b;
}
multiplyNumber.signature = n2;
function divideNumber(a, b) {
  return a / b;
}
divideNumber.signature = n2;
function unaryMinusNumber(x) {
  return -x;
}
unaryMinusNumber.signature = n1;
function unaryPlusNumber(x) {
  return x;
}
unaryPlusNumber.signature = n1;
function cbrtNumber(x) {
  return cbrt(x);
}
cbrtNumber.signature = n1;
function cubeNumber(x) {
  return x * x * x;
}
cubeNumber.signature = n1;
function expNumber(x) {
  return Math.exp(x);
}
expNumber.signature = n1;
function expm1Number(x) {
  return expm1(x);
}
expm1Number.signature = n1;
function gcdNumber(a, b) {
  if (!isInteger2(a) || !isInteger2(b)) {
    throw new Error("Parameters in function gcd must be integer numbers");
  }
  var r;
  while (b !== 0) {
    r = a % b;
    a = b;
    b = r;
  }
  return a < 0 ? -a : a;
}
gcdNumber.signature = n2;
function lcmNumber(a, b) {
  if (!isInteger2(a) || !isInteger2(b)) {
    throw new Error("Parameters in function lcm must be integer numbers");
  }
  if (a === 0 || b === 0) {
    return 0;
  }
  var t;
  var prod = a * b;
  while (b !== 0) {
    t = b;
    b = a % t;
    a = t;
  }
  return Math.abs(prod / a);
}
lcmNumber.signature = n2;
function log10Number(x) {
  return log10(x);
}
log10Number.signature = n1;
function log2Number(x) {
  return log2(x);
}
log2Number.signature = n1;
function log1pNumber(x) {
  return log1p(x);
}
log1pNumber.signature = n1;
function modNumber(x, y) {
  return y === 0 ? x : x - y * Math.floor(x / y);
}
modNumber.signature = n2;
function signNumber(x) {
  return sign(x);
}
signNumber.signature = n1;
function sqrtNumber(x) {
  return Math.sqrt(x);
}
sqrtNumber.signature = n1;
function squareNumber(x) {
  return x * x;
}
squareNumber.signature = n1;
function xgcdNumber(a, b) {
  var t;
  var q;
  var r;
  var x = 0;
  var lastx = 1;
  var y = 1;
  var lasty = 0;
  if (!isInteger2(a) || !isInteger2(b)) {
    throw new Error("Parameters in function xgcd must be integer numbers");
  }
  while (b) {
    q = Math.floor(a / b);
    r = a - q * b;
    t = x;
    x = lastx - q * x;
    lastx = t;
    t = y;
    y = lasty - q * y;
    lasty = t;
    a = b;
    b = r;
  }
  var res;
  if (a < 0) {
    res = [-a, -lastx, -lasty];
  } else {
    res = [a, a ? lastx : 0, lasty];
  }
  return res;
}
xgcdNumber.signature = n2;
function powNumber(x, y) {
  if (x * x < 1 && y === Infinity || x * x > 1 && y === -Infinity) {
    return 0;
  }
  return Math.pow(x, y);
}
powNumber.signature = n2;
function normNumber(x) {
  return Math.abs(x);
}
normNumber.signature = n1;

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/utils/product.js
function product(i, n) {
  if (n < i) {
    return 1;
  }
  if (n === i) {
    return n;
  }
  var half = n + i >> 1;
  return product(i, half) * product(half + 1, n);
}

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/plain/number/combinations.js
function combinationsNumber(n, k) {
  if (!isInteger2(n) || n < 0) {
    throw new TypeError("Positive integer value expected in function combinations");
  }
  if (!isInteger2(k) || k < 0) {
    throw new TypeError("Positive integer value expected in function combinations");
  }
  if (k > n) {
    throw new TypeError("k must be less than or equal to n");
  }
  var nMinusk = n - k;
  var answer = 1;
  var firstnumerator = k < nMinusk ? nMinusk + 1 : k + 1;
  var nextdivisor = 2;
  var lastdivisor = k < nMinusk ? k : nMinusk;
  for (var nextnumerator = firstnumerator; nextnumerator <= n; ++nextnumerator) {
    answer *= nextnumerator;
    while (nextdivisor <= lastdivisor && answer % nextdivisor === 0) {
      answer /= nextdivisor;
      ++nextdivisor;
    }
  }
  if (nextdivisor <= lastdivisor) {
    answer /= product(nextdivisor, lastdivisor);
  }
  return answer;
}
combinationsNumber.signature = "number, number";

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/plain/number/probability.js
function gammaNumber(n) {
  var x;
  if (isInteger2(n)) {
    if (n <= 0) {
      return Number.isFinite(n) ? Infinity : NaN;
    }
    if (n > 171) {
      return Infinity;
    }
    return product(1, n - 1);
  }
  if (n < 0.5) {
    return Math.PI / (Math.sin(Math.PI * n) * gammaNumber(1 - n));
  }
  if (n >= 171.35) {
    return Infinity;
  }
  if (n > 85) {
    var twoN = n * n;
    var threeN = twoN * n;
    var fourN = threeN * n;
    var fiveN = fourN * n;
    return Math.sqrt(2 * Math.PI / n) * Math.pow(n / Math.E, n) * (1 + 1 / (12 * n) + 1 / (288 * twoN) - 139 / (51840 * threeN) - 571 / (2488320 * fourN) + 163879 / (209018880 * fiveN) + 5246819 / (75246796800 * fiveN * n));
  }
  --n;
  x = gammaP[0];
  for (var i = 1; i < gammaP.length; ++i) {
    x += gammaP[i] / (n + i);
  }
  var t = n + gammaG + 0.5;
  return Math.sqrt(2 * Math.PI) * Math.pow(t, n + 0.5) * Math.exp(-t) * x;
}
gammaNumber.signature = "number";
var gammaG = 4.7421875;
var gammaP = [0.9999999999999971, 57.15623566586292, -59.59796035547549, 14.136097974741746, -0.4919138160976202, 3399464998481189e-20, 4652362892704858e-20, -9837447530487956e-20, 1580887032249125e-19, -21026444172410488e-20, 21743961811521265e-20, -1643181065367639e-19, 8441822398385275e-20, -26190838401581408e-21, 36899182659531625e-22];
var lnSqrt2PI = 0.9189385332046728;
var lgammaG = 5;
var lgammaN = 7;
var lgammaSeries = [1.000000000190015, 76.18009172947146, -86.50532032941678, 24.01409824083091, -1.231739572450155, 0.001208650973866179, -5395239384953e-18];
function lgammaNumber(n) {
  if (n < 0) return NaN;
  if (n === 0) return Infinity;
  if (!Number.isFinite(n)) return n;
  if (n < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * n)) - lgammaNumber(1 - n);
  }
  n = n - 1;
  var base = n + lgammaG + 0.5;
  var sum = lgammaSeries[0];
  for (var i = lgammaN - 1; i >= 1; i--) {
    sum += lgammaSeries[i] / (n + i);
  }
  return lnSqrt2PI + (n + 0.5) * Math.log(base) - base + Math.log(sum);
}
lgammaNumber.signature = "number";

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/utils/factory.js
function factory(name25, dependencies26, create3, meta2) {
  function assertAndCreate(scope) {
    var deps = pickShallow(scope, dependencies26.map(stripOptionalNotation));
    assertDependencies(name25, dependencies26, scope);
    return create3(deps);
  }
  assertAndCreate.isFactory = true;
  assertAndCreate.fn = name25;
  assertAndCreate.dependencies = dependencies26.slice().sort();
  if (meta2) {
    assertAndCreate.meta = meta2;
  }
  return assertAndCreate;
}
function isFactory(obj) {
  return typeof obj === "function" && typeof obj.fn === "string" && Array.isArray(obj.dependencies);
}
function assertDependencies(name25, dependencies26, scope) {
  var allDefined = dependencies26.filter((dependency) => !isOptionalDependency(dependency)).every((dependency) => scope[dependency] !== void 0);
  if (!allDefined) {
    var missingDependencies = dependencies26.filter((dependency) => scope[dependency] === void 0);
    throw new Error('Cannot create function "'.concat(name25, '", ') + "some dependencies are missing: ".concat(missingDependencies.map((d) => '"'.concat(d, '"')).join(", "), "."));
  }
}
function isOptionalDependency(dependency) {
  return dependency && dependency[0] === "?";
}
function stripOptionalNotation(dependency) {
  return dependency && dependency[0] === "?" ? dependency.slice(1) : dependency;
}

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/utils/noop.js
function noBignumber() {
  throw new Error('No "bignumber" implementation available');
}
function noFraction() {
  throw new Error('No "fraction" implementation available');
}
function noMatrix() {
  throw new Error('No "matrix" implementation available');
}
function noSubset() {
  throw new Error('No "matrix" implementation available');
}

// node_modules/.pnpm/typed-function@4.2.2/node_modules/typed-function/lib/esm/typed-function.mjs
function ok() {
  return true;
}
function notOk() {
  return false;
}
function undef() {
  return void 0;
}
var NOT_TYPED_FUNCTION = "Argument is not a typed-function.";
function create() {
  function isPlainObject4(x) {
    return typeof x === "object" && x !== null && x.constructor === Object;
  }
  const _types = [{
    name: "number",
    test: function(x) {
      return typeof x === "number";
    }
  }, {
    name: "string",
    test: function(x) {
      return typeof x === "string";
    }
  }, {
    name: "boolean",
    test: function(x) {
      return typeof x === "boolean";
    }
  }, {
    name: "Function",
    test: function(x) {
      return typeof x === "function";
    }
  }, {
    name: "Array",
    test: Array.isArray
  }, {
    name: "Date",
    test: function(x) {
      return x instanceof Date;
    }
  }, {
    name: "RegExp",
    test: function(x) {
      return x instanceof RegExp;
    }
  }, {
    name: "Object",
    test: isPlainObject4
  }, {
    name: "null",
    test: function(x) {
      return x === null;
    }
  }, {
    name: "undefined",
    test: function(x) {
      return x === void 0;
    }
  }];
  const anyType = {
    name: "any",
    test: ok,
    isAny: true
  };
  let typeMap;
  let typeList;
  let nConversions = 0;
  let typed = {
    createCount: 0
  };
  function findType(typeName) {
    const type = typeMap.get(typeName);
    if (type) {
      return type;
    }
    let message = 'Unknown type "' + typeName + '"';
    const name25 = typeName.toLowerCase();
    let otherName;
    for (otherName of typeList) {
      if (otherName.toLowerCase() === name25) {
        message += '. Did you mean "' + otherName + '" ?';
        break;
      }
    }
    throw new TypeError(message);
  }
  function addTypes(types) {
    let beforeSpec = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : "any";
    const beforeIndex = beforeSpec ? findType(beforeSpec).index : typeList.length;
    const newTypes = [];
    for (let i = 0; i < types.length; ++i) {
      if (!types[i] || typeof types[i].name !== "string" || typeof types[i].test !== "function") {
        throw new TypeError("Object with properties {name: string, test: function} expected");
      }
      const typeName = types[i].name;
      if (typeMap.has(typeName)) {
        throw new TypeError('Duplicate type name "' + typeName + '"');
      }
      newTypes.push(typeName);
      typeMap.set(typeName, {
        name: typeName,
        test: types[i].test,
        isAny: types[i].isAny,
        index: beforeIndex + i,
        conversionsTo: []
        // Newly added type can't have any conversions to it
      });
    }
    const affectedTypes = typeList.slice(beforeIndex);
    typeList = typeList.slice(0, beforeIndex).concat(newTypes).concat(affectedTypes);
    for (let i = beforeIndex + newTypes.length; i < typeList.length; ++i) {
      typeMap.get(typeList[i]).index = i;
    }
  }
  function clear() {
    typeMap = /* @__PURE__ */ new Map();
    typeList = [];
    nConversions = 0;
    addTypes([anyType], false);
  }
  clear();
  addTypes(_types);
  function clearConversions() {
    let typeName;
    for (typeName of typeList) {
      typeMap.get(typeName).conversionsTo = [];
    }
    nConversions = 0;
  }
  function findTypeNames(value) {
    const matches = typeList.filter((name25) => {
      const type = typeMap.get(name25);
      return !type.isAny && type.test(value);
    });
    if (matches.length) {
      return matches;
    }
    return ["any"];
  }
  function isTypedFunction(entity) {
    return entity && typeof entity === "function" && "_typedFunctionData" in entity;
  }
  function findSignature(fn, signature, options) {
    if (!isTypedFunction(fn)) {
      throw new TypeError(NOT_TYPED_FUNCTION);
    }
    const exact = options && options.exact;
    const stringSignature = Array.isArray(signature) ? signature.join(",") : signature;
    const params = parseSignature(stringSignature);
    const canonicalSignature = stringifyParams(params);
    if (!exact || canonicalSignature in fn.signatures) {
      const match = fn._typedFunctionData.signatureMap.get(canonicalSignature);
      if (match) {
        return match;
      }
    }
    const nParams = params.length;
    let remainingSignatures;
    if (exact) {
      remainingSignatures = [];
      let name25;
      for (name25 in fn.signatures) {
        remainingSignatures.push(fn._typedFunctionData.signatureMap.get(name25));
      }
    } else {
      remainingSignatures = fn._typedFunctionData.signatures;
    }
    for (let i = 0; i < nParams; ++i) {
      const want = params[i];
      const filteredSignatures = [];
      let possibility;
      for (possibility of remainingSignatures) {
        const have = getParamAtIndex(possibility.params, i);
        if (!have || want.restParam && !have.restParam) {
          continue;
        }
        if (!have.hasAny) {
          const haveTypes = paramTypeSet(have);
          if (want.types.some((wtype) => !haveTypes.has(wtype.name))) {
            continue;
          }
        }
        filteredSignatures.push(possibility);
      }
      remainingSignatures = filteredSignatures;
      if (remainingSignatures.length === 0) break;
    }
    let candidate;
    for (candidate of remainingSignatures) {
      if (candidate.params.length <= nParams) {
        return candidate;
      }
    }
    throw new TypeError("Signature not found (signature: " + (fn.name || "unnamed") + "(" + stringifyParams(params, ", ") + "))");
  }
  function find(fn, signature, options) {
    return findSignature(fn, signature, options).implementation;
  }
  function convert(value, typeName) {
    const type = findType(typeName);
    if (type.test(value)) {
      return value;
    }
    const conversions = type.conversionsTo;
    if (conversions.length === 0) {
      throw new Error("There are no conversions to " + typeName + " defined.");
    }
    for (let i = 0; i < conversions.length; i++) {
      const fromType = findType(conversions[i].from);
      if (fromType.test(value)) {
        return conversions[i].convert(value);
      }
    }
    throw new Error("Cannot convert " + value + " to " + typeName);
  }
  function stringifyParams(params) {
    let separator = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : ",";
    return params.map((p) => p.name).join(separator);
  }
  function parseParam(param) {
    const restParam = param.indexOf("...") === 0;
    const types = !restParam ? param : param.length > 3 ? param.slice(3) : "any";
    const typeDefs = types.split("|").map((s) => findType(s.trim()));
    let hasAny = false;
    let paramName = restParam ? "..." : "";
    const exactTypes = typeDefs.map(function(type) {
      hasAny = type.isAny || hasAny;
      paramName += type.name + "|";
      return {
        name: type.name,
        typeIndex: type.index,
        test: type.test,
        isAny: type.isAny,
        conversion: null,
        conversionIndex: -1
      };
    });
    return {
      types: exactTypes,
      name: paramName.slice(0, -1),
      // remove trailing '|' from above
      hasAny,
      hasConversion: false,
      restParam
    };
  }
  function expandParam(param) {
    const typeNames = param.types.map((t) => t.name);
    const matchingConversions = availableConversions(typeNames);
    let hasAny = param.hasAny;
    let newName = param.name;
    const convertibleTypes = matchingConversions.map(function(conversion) {
      const type = findType(conversion.from);
      hasAny = type.isAny || hasAny;
      newName += "|" + conversion.from;
      return {
        name: conversion.from,
        typeIndex: type.index,
        test: type.test,
        isAny: type.isAny,
        conversion,
        conversionIndex: conversion.index
      };
    });
    return {
      types: param.types.concat(convertibleTypes),
      name: newName,
      hasAny,
      hasConversion: convertibleTypes.length > 0,
      restParam: param.restParam
    };
  }
  function paramTypeSet(param) {
    if (!param.typeSet) {
      param.typeSet = /* @__PURE__ */ new Set();
      param.types.forEach((type) => param.typeSet.add(type.name));
    }
    return param.typeSet;
  }
  function parseSignature(rawSignature) {
    const params = [];
    if (typeof rawSignature !== "string") {
      throw new TypeError("Signatures must be strings");
    }
    const signature = rawSignature.trim();
    if (signature === "") {
      return params;
    }
    const rawParams = signature.split(",");
    for (let i = 0; i < rawParams.length; ++i) {
      const parsedParam = parseParam(rawParams[i].trim());
      if (parsedParam.restParam && i !== rawParams.length - 1) {
        throw new SyntaxError('Unexpected rest parameter "' + rawParams[i] + '": only allowed for the last parameter');
      }
      if (parsedParam.types.length === 0) {
        return null;
      }
      params.push(parsedParam);
    }
    return params;
  }
  function hasRestParam(params) {
    const param = last(params);
    return param ? param.restParam : false;
  }
  function compileTest(param) {
    if (!param || param.types.length === 0) {
      return ok;
    } else if (param.types.length === 1) {
      return findType(param.types[0].name).test;
    } else if (param.types.length === 2) {
      const test0 = findType(param.types[0].name).test;
      const test1 = findType(param.types[1].name).test;
      return function or(x) {
        return test0(x) || test1(x);
      };
    } else {
      const tests = param.types.map(function(type) {
        return findType(type.name).test;
      });
      return function or(x) {
        for (let i = 0; i < tests.length; i++) {
          if (tests[i](x)) {
            return true;
          }
        }
        return false;
      };
    }
  }
  function compileTests(params) {
    let tests, test0, test1;
    if (hasRestParam(params)) {
      tests = initial(params).map(compileTest);
      const varIndex = tests.length;
      const lastTest = compileTest(last(params));
      const testRestParam = function(args) {
        for (let i = varIndex; i < args.length; i++) {
          if (!lastTest(args[i])) {
            return false;
          }
        }
        return true;
      };
      return function testArgs(args) {
        for (let i = 0; i < tests.length; i++) {
          if (!tests[i](args[i])) {
            return false;
          }
        }
        return testRestParam(args) && args.length >= varIndex + 1;
      };
    } else {
      if (params.length === 0) {
        return function testArgs(args) {
          return args.length === 0;
        };
      } else if (params.length === 1) {
        test0 = compileTest(params[0]);
        return function testArgs(args) {
          return test0(args[0]) && args.length === 1;
        };
      } else if (params.length === 2) {
        test0 = compileTest(params[0]);
        test1 = compileTest(params[1]);
        return function testArgs(args) {
          return test0(args[0]) && test1(args[1]) && args.length === 2;
        };
      } else {
        tests = params.map(compileTest);
        return function testArgs(args) {
          for (let i = 0; i < tests.length; i++) {
            if (!tests[i](args[i])) {
              return false;
            }
          }
          return args.length === tests.length;
        };
      }
    }
  }
  function getParamAtIndex(params, index) {
    return index < params.length ? params[index] : hasRestParam(params) ? last(params) : null;
  }
  function getTypeSetAtIndex(params, index) {
    const param = getParamAtIndex(params, index);
    if (!param) {
      return /* @__PURE__ */ new Set();
    }
    return paramTypeSet(param);
  }
  function isExactType(type) {
    return type.conversion === null || type.conversion === void 0;
  }
  function mergeExpectedParams(signatures, index) {
    const typeSet = /* @__PURE__ */ new Set();
    signatures.forEach((signature) => {
      const paramSet = getTypeSetAtIndex(signature.params, index);
      let name25;
      for (name25 of paramSet) {
        typeSet.add(name25);
      }
    });
    return typeSet.has("any") ? ["any"] : Array.from(typeSet);
  }
  function createError(name25, args, signatures) {
    let err, expected;
    const _name = name25 || "unnamed";
    let matchingSignatures = signatures;
    let index;
    for (index = 0; index < args.length; index++) {
      const nextMatchingDefs = [];
      matchingSignatures.forEach((signature) => {
        const param = getParamAtIndex(signature.params, index);
        const test = compileTest(param);
        if ((index < signature.params.length || hasRestParam(signature.params)) && test(args[index])) {
          nextMatchingDefs.push(signature);
        }
      });
      if (nextMatchingDefs.length === 0) {
        expected = mergeExpectedParams(matchingSignatures, index);
        if (expected.length > 0) {
          const actualTypes = findTypeNames(args[index]);
          err = new TypeError("Unexpected type of argument in function " + _name + " (expected: " + expected.join(" or ") + ", actual: " + actualTypes.join(" | ") + ", index: " + index + ")");
          err.data = {
            category: "wrongType",
            fn: _name,
            index,
            actual: actualTypes,
            expected
          };
          return err;
        }
      } else {
        matchingSignatures = nextMatchingDefs;
      }
    }
    const lengths = matchingSignatures.map(function(signature) {
      return hasRestParam(signature.params) ? Infinity : signature.params.length;
    });
    if (args.length < Math.min.apply(null, lengths)) {
      expected = mergeExpectedParams(matchingSignatures, index);
      err = new TypeError("Too few arguments in function " + _name + " (expected: " + expected.join(" or ") + ", index: " + args.length + ")");
      err.data = {
        category: "tooFewArgs",
        fn: _name,
        index: args.length,
        expected
      };
      return err;
    }
    const maxLength = Math.max.apply(null, lengths);
    if (args.length > maxLength) {
      err = new TypeError("Too many arguments in function " + _name + " (expected: " + maxLength + ", actual: " + args.length + ")");
      err.data = {
        category: "tooManyArgs",
        fn: _name,
        index: args.length,
        expectedLength: maxLength
      };
      return err;
    }
    const argTypes = [];
    for (let i = 0; i < args.length; ++i) {
      argTypes.push(findTypeNames(args[i]).join("|"));
    }
    err = new TypeError('Arguments of type "' + argTypes.join(", ") + '" do not match any of the defined signatures of function ' + _name + ".");
    err.data = {
      category: "mismatch",
      actual: argTypes
    };
    return err;
  }
  function getLowestTypeIndex(param) {
    let min = typeList.length + 1;
    for (let i = 0; i < param.types.length; i++) {
      min = Math.min(min, param.types[i].typeIndex);
    }
    return min;
  }
  function getLowestConversionIndex(param) {
    let min = nConversions + 1;
    for (let i = 0; i < param.types.length; i++) {
      if (!isExactType(param.types[i])) {
        min = Math.min(min, param.types[i].conversionIndex);
      }
    }
    return min;
  }
  function compareParams(param1, param2) {
    if (param1.hasAny) {
      if (!param2.hasAny) {
        return 0.1;
      }
    } else if (param2.hasAny) {
      return -0.1;
    }
    if (param1.restParam) {
      if (!param2.restParam) {
        return 0.01;
      }
    } else if (param2.restParam) {
      return -0.01;
    }
    const typeDiff = getLowestTypeIndex(param1) - getLowestTypeIndex(param2);
    if (typeDiff < 0) {
      return -1e-3;
    }
    if (typeDiff > 0) {
      return 1e-3;
    }
    const conv1 = getLowestConversionIndex(param1);
    const conv2 = getLowestConversionIndex(param2);
    if (param1.hasConversion) {
      if (!param2.hasConversion) {
        return (1 + conv1) * 1e-6;
      }
    } else if (param2.hasConversion) {
      return -(1 + conv2) * 1e-6;
    }
    const convDiff = conv1 - conv2;
    if (convDiff < 0) {
      return -1e-7;
    }
    if (convDiff > 0) {
      return 1e-7;
    }
    return 0;
  }
  function compareSignatures(signature1, signature2) {
    const pars1 = signature1.params;
    const pars2 = signature2.params;
    const last1 = last(pars1);
    const last2 = last(pars2);
    const hasRest1 = hasRestParam(pars1);
    const hasRest2 = hasRestParam(pars2);
    if (hasRest1 && last1.hasAny) {
      if (!hasRest2 || !last2.hasAny) {
        return 1e7;
      }
    } else if (hasRest2 && last2.hasAny) {
      return -1e7;
    }
    let any1 = 0;
    let conv1 = 0;
    let par;
    for (par of pars1) {
      if (par.hasAny) ++any1;
      if (par.hasConversion) ++conv1;
    }
    let any2 = 0;
    let conv2 = 0;
    for (par of pars2) {
      if (par.hasAny) ++any2;
      if (par.hasConversion) ++conv2;
    }
    if (any1 !== any2) {
      return (any1 - any2) * 1e6;
    }
    if (hasRest1 && last1.hasConversion) {
      if (!hasRest2 || !last2.hasConversion) {
        return 1e5;
      }
    } else if (hasRest2 && last2.hasConversion) {
      return -1e5;
    }
    if (conv1 !== conv2) {
      return (conv1 - conv2) * 1e4;
    }
    if (hasRest1) {
      if (!hasRest2) {
        return 1e3;
      }
    } else if (hasRest2) {
      return -1e3;
    }
    const lengthCriterion = (pars1.length - pars2.length) * (hasRest1 ? -100 : 100);
    if (lengthCriterion !== 0) {
      return lengthCriterion;
    }
    const comparisons = [];
    let tc = 0;
    for (let i = 0; i < pars1.length; ++i) {
      const thisComparison = compareParams(pars1[i], pars2[i]);
      comparisons.push(thisComparison);
      tc += thisComparison;
    }
    if (tc !== 0) {
      return (tc < 0 ? -10 : 10) + tc;
    }
    let c;
    let bonus = 9;
    const decrement = bonus / (comparisons.length + 1);
    for (c of comparisons) {
      if (c !== 0) {
        return (c < 0 ? -bonus : bonus) + c;
      }
      bonus -= decrement;
    }
    return 0;
  }
  function availableConversions(typeNames) {
    if (typeNames.length === 0) {
      return [];
    }
    const types = typeNames.map(findType);
    if (typeNames.length === 1) return types[0].conversionsTo;
    const knownTypes = new Set(typeNames);
    const convertibleTypes = /* @__PURE__ */ new Set();
    for (let i = 0; i < types.length; ++i) {
      for (const match of types[i].conversionsTo) {
        if (!knownTypes.has(match.from)) convertibleTypes.add(match.from);
      }
    }
    const matches = [];
    for (const typeName of convertibleTypes) {
      let bestIndex = nConversions + 1;
      let bestConversion = null;
      for (let i = 0; i < types.length; ++i) {
        for (const match of types[i].conversionsTo) {
          if (match.from === typeName && match.index < bestIndex) {
            bestIndex = match.index;
            bestConversion = match;
          }
        }
      }
      matches.push(bestConversion);
    }
    return matches;
  }
  function compileArgsPreprocessing(params, fn) {
    let fnConvert = fn;
    let name25 = "";
    if (params.some((p) => p.hasConversion)) {
      const restParam = hasRestParam(params);
      const compiledConversions = params.map(compileArgConversion);
      name25 = compiledConversions.map((conv) => conv.name).join(";");
      fnConvert = function convertArgs() {
        const args = [];
        const last2 = restParam ? arguments.length - 1 : arguments.length;
        for (let i = 0; i < last2; i++) {
          args[i] = compiledConversions[i](arguments[i]);
        }
        if (restParam) {
          args[last2] = arguments[last2].map(compiledConversions[last2]);
        }
        return fn.apply(this, args);
      };
    }
    let fnPreprocess = fnConvert;
    if (hasRestParam(params)) {
      const offset = params.length - 1;
      fnPreprocess = function preprocessRestParams() {
        return fnConvert.apply(this, slice(arguments, 0, offset).concat([slice(arguments, offset)]));
      };
    }
    if (name25) Object.defineProperty(fnPreprocess, "name", {
      value: name25
    });
    return fnPreprocess;
  }
  function compileArgConversion(param) {
    let test0, test1, conversion0, conversion1;
    const tests = [];
    const conversions = [];
    let name25 = "";
    param.types.forEach(function(type) {
      if (type.conversion) {
        name25 += type.conversion.from + "~>" + type.conversion.to + ",";
        tests.push(findType(type.conversion.from).test);
        conversions.push(type.conversion.convert);
      }
    });
    if (name25) name25 = name25.slice(0, -1);
    else name25 = "pass";
    let convertor = (arg) => arg;
    switch (conversions.length) {
      case 0:
        break;
      case 1:
        test0 = tests[0];
        conversion0 = conversions[0];
        convertor = function convertArg(arg) {
          if (test0(arg)) {
            return conversion0(arg);
          }
          return arg;
        };
        break;
      case 2:
        test0 = tests[0];
        test1 = tests[1];
        conversion0 = conversions[0];
        conversion1 = conversions[1];
        convertor = function convertArg(arg) {
          if (test0(arg)) {
            return conversion0(arg);
          }
          if (test1(arg)) {
            return conversion1(arg);
          }
          return arg;
        };
        break;
      default:
        convertor = function convertArg(arg) {
          for (let i = 0; i < conversions.length; i++) {
            if (tests[i](arg)) {
              return conversions[i](arg);
            }
          }
          return arg;
        };
    }
    Object.defineProperty(convertor, "name", {
      value: name25
    });
    return convertor;
  }
  function splitParams(params) {
    function _splitParams(params2, index, paramsSoFar) {
      if (index < params2.length) {
        const param = params2[index];
        let resultingParams = [];
        if (param.restParam) {
          const exactTypes = param.types.filter(isExactType);
          if (exactTypes.length < param.types.length) {
            resultingParams.push({
              types: exactTypes,
              name: "..." + exactTypes.map((t) => t.name).join("|"),
              hasAny: exactTypes.some((t) => t.isAny),
              hasConversion: false,
              restParam: true
            });
          }
          resultingParams.push(param);
        } else {
          resultingParams = param.types.map(function(type) {
            return {
              types: [type],
              name: type.name,
              hasAny: type.isAny,
              hasConversion: type.conversion,
              restParam: false
            };
          });
        }
        return flatMap(resultingParams, function(nextParam) {
          return _splitParams(params2, index + 1, paramsSoFar.concat([nextParam]));
        });
      } else {
        return [paramsSoFar];
      }
    }
    return _splitParams(params, 0, []);
  }
  function conflicting(params1, params2) {
    const ii = Math.max(params1.length, params2.length);
    for (let i = 0; i < ii; i++) {
      const typeSet1 = getTypeSetAtIndex(params1, i);
      const typeSet2 = getTypeSetAtIndex(params2, i);
      let overlap = false;
      let name25;
      for (name25 of typeSet2) {
        if (typeSet1.has(name25)) {
          overlap = true;
          break;
        }
      }
      if (!overlap) {
        return false;
      }
    }
    const len1 = params1.length;
    const len2 = params2.length;
    const restParam1 = hasRestParam(params1);
    const restParam2 = hasRestParam(params2);
    return restParam1 ? restParam2 ? len1 === len2 : len2 >= len1 : restParam2 ? len1 >= len2 : len1 === len2;
  }
  function clearResolutions(functionList) {
    return functionList.map((fn) => {
      if (isReferToSelf(fn)) {
        return referToSelf(fn.referToSelf.callback);
      }
      if (isReferTo(fn)) {
        return makeReferTo(fn.referTo.references, fn.referTo.callback);
      }
      return fn;
    });
  }
  function collectResolutions(references, functionList, signatureMap) {
    const resolvedReferences = [];
    let reference;
    for (reference of references) {
      let resolution = signatureMap[reference];
      if (typeof resolution !== "number") {
        throw new TypeError('No definition for referenced signature "' + reference + '"');
      }
      resolution = functionList[resolution];
      if (typeof resolution !== "function") {
        return false;
      }
      resolvedReferences.push(resolution);
    }
    return resolvedReferences;
  }
  function resolveReferences(functionList, signatureMap, self) {
    const resolvedFunctions = clearResolutions(functionList);
    const isResolved = new Array(resolvedFunctions.length).fill(false);
    let leftUnresolved = true;
    while (leftUnresolved) {
      leftUnresolved = false;
      let nothingResolved = true;
      for (let i = 0; i < resolvedFunctions.length; ++i) {
        if (isResolved[i]) continue;
        const fn = resolvedFunctions[i];
        if (isReferToSelf(fn)) {
          resolvedFunctions[i] = fn.referToSelf.callback(self);
          resolvedFunctions[i].referToSelf = fn.referToSelf;
          isResolved[i] = true;
          nothingResolved = false;
        } else if (isReferTo(fn)) {
          const resolvedReferences = collectResolutions(fn.referTo.references, resolvedFunctions, signatureMap);
          if (resolvedReferences) {
            resolvedFunctions[i] = fn.referTo.callback.apply(this, resolvedReferences);
            resolvedFunctions[i].referTo = fn.referTo;
            isResolved[i] = true;
            nothingResolved = false;
          } else {
            leftUnresolved = true;
          }
        }
      }
      if (nothingResolved && leftUnresolved) {
        throw new SyntaxError("Circular reference detected in resolving typed.referTo");
      }
    }
    return resolvedFunctions;
  }
  function validateDeprecatedThis(signaturesMap) {
    const deprecatedThisRegex = /\bthis(\(|\.signatures\b)/;
    Object.keys(signaturesMap).forEach((signature) => {
      const fn = signaturesMap[signature];
      if (deprecatedThisRegex.test(fn.toString())) {
        throw new SyntaxError("Using `this` to self-reference a function is deprecated since typed-function@3. Use typed.referTo and typed.referToSelf instead.");
      }
    });
  }
  function createTypedFunction(name25, rawSignaturesMap) {
    typed.createCount++;
    if (Object.keys(rawSignaturesMap).length === 0) {
      throw new SyntaxError("No signatures provided");
    }
    if (typed.warnAgainstDeprecatedThis) {
      validateDeprecatedThis(rawSignaturesMap);
    }
    const parsedParams = [];
    const originalFunctions = [];
    const signaturesMap = {};
    const preliminarySignatures = [];
    let signature;
    for (signature in rawSignaturesMap) {
      if (!Object.prototype.hasOwnProperty.call(rawSignaturesMap, signature)) {
        continue;
      }
      const params = parseSignature(signature);
      if (!params) continue;
      parsedParams.forEach(function(pp) {
        if (conflicting(pp, params)) {
          throw new TypeError('Conflicting signatures "' + stringifyParams(pp) + '" and "' + stringifyParams(params) + '".');
        }
      });
      parsedParams.push(params);
      const functionIndex = originalFunctions.length;
      originalFunctions.push(rawSignaturesMap[signature]);
      const conversionParams = params.map(expandParam);
      let sp;
      for (sp of splitParams(conversionParams)) {
        const spName = stringifyParams(sp);
        preliminarySignatures.push({
          params: sp,
          name: spName,
          fn: functionIndex
        });
        if (sp.every((p) => !p.hasConversion)) {
          signaturesMap[spName] = functionIndex;
        }
      }
    }
    preliminarySignatures.sort(compareSignatures);
    const resolvedFunctions = resolveReferences(originalFunctions, signaturesMap, theTypedFn);
    let s;
    for (s in signaturesMap) {
      if (Object.prototype.hasOwnProperty.call(signaturesMap, s)) {
        signaturesMap[s] = resolvedFunctions[signaturesMap[s]];
      }
    }
    const signatures = [];
    const internalSignatureMap = /* @__PURE__ */ new Map();
    for (s of preliminarySignatures) {
      if (!internalSignatureMap.has(s.name)) {
        s.fn = resolvedFunctions[s.fn];
        signatures.push(s);
        internalSignatureMap.set(s.name, s);
      }
    }
    const ok0 = signatures[0] && signatures[0].params.length <= 2 && !hasRestParam(signatures[0].params);
    const ok1 = signatures[1] && signatures[1].params.length <= 2 && !hasRestParam(signatures[1].params);
    const ok2 = signatures[2] && signatures[2].params.length <= 2 && !hasRestParam(signatures[2].params);
    const ok3 = signatures[3] && signatures[3].params.length <= 2 && !hasRestParam(signatures[3].params);
    const ok4 = signatures[4] && signatures[4].params.length <= 2 && !hasRestParam(signatures[4].params);
    const ok5 = signatures[5] && signatures[5].params.length <= 2 && !hasRestParam(signatures[5].params);
    const allOk = ok0 && ok1 && ok2 && ok3 && ok4 && ok5;
    for (let i = 0; i < signatures.length; ++i) {
      signatures[i].test = compileTests(signatures[i].params);
    }
    const test00 = ok0 ? compileTest(signatures[0].params[0]) : notOk;
    const test10 = ok1 ? compileTest(signatures[1].params[0]) : notOk;
    const test20 = ok2 ? compileTest(signatures[2].params[0]) : notOk;
    const test30 = ok3 ? compileTest(signatures[3].params[0]) : notOk;
    const test40 = ok4 ? compileTest(signatures[4].params[0]) : notOk;
    const test50 = ok5 ? compileTest(signatures[5].params[0]) : notOk;
    const test01 = ok0 ? compileTest(signatures[0].params[1]) : notOk;
    const test11 = ok1 ? compileTest(signatures[1].params[1]) : notOk;
    const test21 = ok2 ? compileTest(signatures[2].params[1]) : notOk;
    const test31 = ok3 ? compileTest(signatures[3].params[1]) : notOk;
    const test41 = ok4 ? compileTest(signatures[4].params[1]) : notOk;
    const test51 = ok5 ? compileTest(signatures[5].params[1]) : notOk;
    for (let i = 0; i < signatures.length; ++i) {
      signatures[i].implementation = compileArgsPreprocessing(signatures[i].params, signatures[i].fn);
    }
    const fn0 = ok0 ? signatures[0].implementation : undef;
    const fn1 = ok1 ? signatures[1].implementation : undef;
    const fn2 = ok2 ? signatures[2].implementation : undef;
    const fn3 = ok3 ? signatures[3].implementation : undef;
    const fn4 = ok4 ? signatures[4].implementation : undef;
    const fn5 = ok5 ? signatures[5].implementation : undef;
    const len0 = ok0 ? signatures[0].params.length : -1;
    const len1 = ok1 ? signatures[1].params.length : -1;
    const len2 = ok2 ? signatures[2].params.length : -1;
    const len3 = ok3 ? signatures[3].params.length : -1;
    const len4 = ok4 ? signatures[4].params.length : -1;
    const len5 = ok5 ? signatures[5].params.length : -1;
    const iStart = allOk ? 6 : 0;
    const iEnd = signatures.length;
    const tests = signatures.map((s2) => s2.test);
    const fns = signatures.map((s2) => s2.implementation);
    const generic = function generic2() {
      "use strict";
      for (let i = iStart; i < iEnd; i++) {
        if (tests[i](arguments)) {
          return fns[i].apply(this, arguments);
        }
      }
      return typed.onMismatch(name25, arguments, signatures);
    };
    function theTypedFn(arg0, arg1) {
      "use strict";
      if (arguments.length === len0 && test00(arg0) && test01(arg1)) {
        return fn0.apply(this, arguments);
      }
      if (arguments.length === len1 && test10(arg0) && test11(arg1)) {
        return fn1.apply(this, arguments);
      }
      if (arguments.length === len2 && test20(arg0) && test21(arg1)) {
        return fn2.apply(this, arguments);
      }
      if (arguments.length === len3 && test30(arg0) && test31(arg1)) {
        return fn3.apply(this, arguments);
      }
      if (arguments.length === len4 && test40(arg0) && test41(arg1)) {
        return fn4.apply(this, arguments);
      }
      if (arguments.length === len5 && test50(arg0) && test51(arg1)) {
        return fn5.apply(this, arguments);
      }
      return generic.apply(this, arguments);
    }
    try {
      Object.defineProperty(theTypedFn, "name", {
        value: name25
      });
    } catch (err) {
    }
    theTypedFn.signatures = signaturesMap;
    theTypedFn._typedFunctionData = {
      signatures,
      signatureMap: internalSignatureMap
    };
    return theTypedFn;
  }
  function _onMismatch(name25, args, signatures) {
    throw createError(name25, args, signatures);
  }
  function initial(arr) {
    return slice(arr, 0, arr.length - 1);
  }
  function last(arr) {
    return arr[arr.length - 1];
  }
  function slice(arr, start, end) {
    return Array.prototype.slice.call(arr, start, end);
  }
  function findInArray(arr, test) {
    for (let i = 0; i < arr.length; i++) {
      if (test(arr[i])) {
        return arr[i];
      }
    }
    return void 0;
  }
  function flatMap(arr, callback) {
    return Array.prototype.concat.apply([], arr.map(callback));
  }
  function referTo() {
    const references = initial(arguments).map((s) => stringifyParams(parseSignature(s)));
    const callback = last(arguments);
    if (typeof callback !== "function") {
      throw new TypeError("Callback function expected as last argument");
    }
    return makeReferTo(references, callback);
  }
  function makeReferTo(references, callback) {
    return {
      referTo: {
        references,
        callback
      }
    };
  }
  function referToSelf(callback) {
    if (typeof callback !== "function") {
      throw new TypeError("Callback function expected as first argument");
    }
    return {
      referToSelf: {
        callback
      }
    };
  }
  function isReferTo(objectOrFn) {
    return objectOrFn && typeof objectOrFn.referTo === "object" && Array.isArray(objectOrFn.referTo.references) && typeof objectOrFn.referTo.callback === "function";
  }
  function isReferToSelf(objectOrFn) {
    return objectOrFn && typeof objectOrFn.referToSelf === "object" && typeof objectOrFn.referToSelf.callback === "function";
  }
  function checkName(nameSoFar, newName) {
    if (!nameSoFar) {
      return newName;
    }
    if (newName && newName !== nameSoFar) {
      const err = new Error("Function names do not match (expected: " + nameSoFar + ", actual: " + newName + ")");
      err.data = {
        actual: newName,
        expected: nameSoFar
      };
      throw err;
    }
    return nameSoFar;
  }
  function getObjectName(obj) {
    let name25;
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key) && (isTypedFunction(obj[key]) || typeof obj[key].signature === "string")) {
        name25 = checkName(name25, obj[key].name);
      }
    }
    return name25;
  }
  function mergeSignatures(dest, source) {
    let key;
    for (key in source) {
      if (Object.prototype.hasOwnProperty.call(source, key)) {
        if (key in dest) {
          if (source[key] !== dest[key]) {
            const err = new Error('Signature "' + key + '" is defined twice');
            err.data = {
              signature: key,
              sourceFunction: source[key],
              destFunction: dest[key]
            };
            throw err;
          }
        }
        dest[key] = source[key];
      }
    }
  }
  const saveTyped = typed;
  typed = function(maybeName) {
    const named = typeof maybeName === "string";
    const start = named ? 1 : 0;
    let name25 = named ? maybeName : "";
    const allSignatures = {};
    for (let i = start; i < arguments.length; ++i) {
      const item = arguments[i];
      let theseSignatures = {};
      let thisName;
      if (typeof item === "function") {
        thisName = item.name;
        if (typeof item.signature === "string") {
          theseSignatures[item.signature] = item;
        } else if (isTypedFunction(item)) {
          theseSignatures = item.signatures;
        }
      } else if (isPlainObject4(item)) {
        theseSignatures = item;
        if (!named) {
          thisName = getObjectName(item);
        }
      }
      if (Object.keys(theseSignatures).length === 0) {
        const err = new TypeError("Argument to 'typed' at index " + i + " is not a (typed) function, nor an object with signatures as keys and functions as values.");
        err.data = {
          index: i,
          argument: item
        };
        throw err;
      }
      if (!named) {
        name25 = checkName(name25, thisName);
      }
      mergeSignatures(allSignatures, theseSignatures);
    }
    return createTypedFunction(name25 || "", allSignatures);
  };
  typed.create = create;
  typed.createCount = saveTyped.createCount;
  typed.onMismatch = _onMismatch;
  typed.throwMismatchError = _onMismatch;
  typed.createError = createError;
  typed.clear = clear;
  typed.clearConversions = clearConversions;
  typed.addTypes = addTypes;
  typed._findType = findType;
  typed.referTo = referTo;
  typed.referToSelf = referToSelf;
  typed.convert = convert;
  typed.findSignature = findSignature;
  typed.find = find;
  typed.isTypedFunction = isTypedFunction;
  typed.warnAgainstDeprecatedThis = true;
  typed.addType = function(type, beforeObjectTest) {
    let before = "any";
    if (beforeObjectTest !== false && typeMap.has("Object")) {
      before = "Object";
    }
    typed.addTypes([type], before);
  };
  function _validateConversion(conversion) {
    if (!conversion || typeof conversion.from !== "string" || typeof conversion.to !== "string" || typeof conversion.convert !== "function") {
      throw new TypeError("Object with properties {from: string, to: string, convert: function} expected");
    }
    if (conversion.to === conversion.from) {
      throw new SyntaxError('Illegal to define conversion from "' + conversion.from + '" to itself.');
    }
  }
  typed.addConversion = function(conversion) {
    let options = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {
      override: false
    };
    _validateConversion(conversion);
    const to = findType(conversion.to);
    const existing = to.conversionsTo.find((other) => other.from === conversion.from);
    if (existing) {
      if (options && options.override) {
        typed.removeConversion({
          from: existing.from,
          to: conversion.to,
          convert: existing.convert
        });
      } else {
        throw new Error('There is already a conversion from "' + conversion.from + '" to "' + to.name + '"');
      }
    }
    to.conversionsTo.push({
      from: conversion.from,
      to: to.name,
      convert: conversion.convert,
      index: nConversions++
    });
  };
  typed.addConversions = function(conversions, options) {
    conversions.forEach((conversion) => typed.addConversion(conversion, options));
  };
  typed.removeConversion = function(conversion) {
    _validateConversion(conversion);
    const to = findType(conversion.to);
    const existingConversion = findInArray(to.conversionsTo, (c) => c.from === conversion.from);
    if (!existingConversion) {
      throw new Error("Attempt to remove nonexistent conversion from " + conversion.from + " to " + conversion.to);
    }
    if (existingConversion.convert !== conversion.convert) {
      throw new Error("Conversion to remove does not match existing conversion");
    }
    const index = to.conversionsTo.indexOf(existingConversion);
    to.conversionsTo.splice(index, 1);
  };
  typed.resolve = function(tf, argList) {
    if (!isTypedFunction(tf)) {
      throw new TypeError(NOT_TYPED_FUNCTION);
    }
    const sigs = tf._typedFunctionData.signatures;
    for (let i = 0; i < sigs.length; ++i) {
      if (sigs[i].test(argList)) {
        return sigs[i];
      }
    }
    return null;
  };
  return typed;
}
var typed_function_default = create();

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/core/function/typed.js
var _createTyped2 = function _createTyped() {
  _createTyped2 = typed_function_default.create;
  return typed_function_default;
};
var dependencies = ["?BigNumber", "?Complex", "?DenseMatrix", "?Fraction"];
var createTyped = /* @__PURE__ */ factory("typed", dependencies, function createTyped2(_ref) {
  var {
    BigNumber,
    Complex,
    DenseMatrix,
    Fraction
  } = _ref;
  var typed = _createTyped2();
  typed.clear();
  typed.addTypes([
    {
      name: "number",
      test: isNumber
    },
    {
      name: "Complex",
      test: isComplex
    },
    {
      name: "BigNumber",
      test: isBigNumber
    },
    {
      name: "bigint",
      test: isBigInt
    },
    {
      name: "Fraction",
      test: isFraction
    },
    {
      name: "Unit",
      test: isUnit
    },
    // The following type matches a valid variable name, i.e., an alphanumeric
    // string starting with an alphabetic character. It is used (at least)
    // in the definition of the derivative() function, as the argument telling
    // what to differentiate over must (currently) be a variable.
    // TODO: deprecate the identifier type (it's not used anymore, see https://github.com/josdejong/mathjs/issues/3253)
    {
      name: "identifier",
      test: (s) => isString && /^(?:[A-Za-z\xAA\xB5\xBA\xC0-\xD6\xD8-\xF6\xF8-\u02C1\u02C6-\u02D1\u02E0-\u02E4\u02EC\u02EE\u0370-\u0374\u0376\u0377\u037A-\u037D\u037F\u0386\u0388-\u038A\u038C\u038E-\u03A1\u03A3-\u03F5\u03F7-\u0481\u048A-\u052F\u0531-\u0556\u0559\u0560-\u0588\u05D0-\u05EA\u05EF-\u05F2\u0620-\u064A\u066E\u066F\u0671-\u06D3\u06D5\u06E5\u06E6\u06EE\u06EF\u06FA-\u06FC\u06FF\u0710\u0712-\u072F\u074D-\u07A5\u07B1\u07CA-\u07EA\u07F4\u07F5\u07FA\u0800-\u0815\u081A\u0824\u0828\u0840-\u0858\u0860-\u086A\u0870-\u0887\u0889-\u088F\u08A0-\u08C9\u0904-\u0939\u093D\u0950\u0958-\u0961\u0971-\u0980\u0985-\u098C\u098F\u0990\u0993-\u09A8\u09AA-\u09B0\u09B2\u09B6-\u09B9\u09BD\u09CE\u09DC\u09DD\u09DF-\u09E1\u09F0\u09F1\u09FC\u0A05-\u0A0A\u0A0F\u0A10\u0A13-\u0A28\u0A2A-\u0A30\u0A32\u0A33\u0A35\u0A36\u0A38\u0A39\u0A59-\u0A5C\u0A5E\u0A72-\u0A74\u0A85-\u0A8D\u0A8F-\u0A91\u0A93-\u0AA8\u0AAA-\u0AB0\u0AB2\u0AB3\u0AB5-\u0AB9\u0ABD\u0AD0\u0AE0\u0AE1\u0AF9\u0B05-\u0B0C\u0B0F\u0B10\u0B13-\u0B28\u0B2A-\u0B30\u0B32\u0B33\u0B35-\u0B39\u0B3D\u0B5C\u0B5D\u0B5F-\u0B61\u0B71\u0B83\u0B85-\u0B8A\u0B8E-\u0B90\u0B92-\u0B95\u0B99\u0B9A\u0B9C\u0B9E\u0B9F\u0BA3\u0BA4\u0BA8-\u0BAA\u0BAE-\u0BB9\u0BD0\u0C05-\u0C0C\u0C0E-\u0C10\u0C12-\u0C28\u0C2A-\u0C39\u0C3D\u0C58-\u0C5A\u0C5C\u0C5D\u0C60\u0C61\u0C80\u0C85-\u0C8C\u0C8E-\u0C90\u0C92-\u0CA8\u0CAA-\u0CB3\u0CB5-\u0CB9\u0CBD\u0CDC-\u0CDE\u0CE0\u0CE1\u0CF1\u0CF2\u0D04-\u0D0C\u0D0E-\u0D10\u0D12-\u0D3A\u0D3D\u0D4E\u0D54-\u0D56\u0D5F-\u0D61\u0D7A-\u0D7F\u0D85-\u0D96\u0D9A-\u0DB1\u0DB3-\u0DBB\u0DBD\u0DC0-\u0DC6\u0E01-\u0E30\u0E32\u0E33\u0E40-\u0E46\u0E81\u0E82\u0E84\u0E86-\u0E8A\u0E8C-\u0EA3\u0EA5\u0EA7-\u0EB0\u0EB2\u0EB3\u0EBD\u0EC0-\u0EC4\u0EC6\u0EDC-\u0EDF\u0F00\u0F40-\u0F47\u0F49-\u0F6C\u0F88-\u0F8C\u1000-\u102A\u103F\u1050-\u1055\u105A-\u105D\u1061\u1065\u1066\u106E-\u1070\u1075-\u1081\u108E\u10A0-\u10C5\u10C7\u10CD\u10D0-\u10FA\u10FC-\u1248\u124A-\u124D\u1250-\u1256\u1258\u125A-\u125D\u1260-\u1288\u128A-\u128D\u1290-\u12B0\u12B2-\u12B5\u12B8-\u12BE\u12C0\u12C2-\u12C5\u12C8-\u12D6\u12D8-\u1310\u1312-\u1315\u1318-\u135A\u1380-\u138F\u13A0-\u13F5\u13F8-\u13FD\u1401-\u166C\u166F-\u167F\u1681-\u169A\u16A0-\u16EA\u16F1-\u16F8\u1700-\u1711\u171F-\u1731\u1740-\u1751\u1760-\u176C\u176E-\u1770\u1780-\u17B3\u17D7\u17DC\u1820-\u1878\u1880-\u1884\u1887-\u18A8\u18AA\u18B0-\u18F5\u1900-\u191E\u1950-\u196D\u1970-\u1974\u1980-\u19AB\u19B0-\u19C9\u1A00-\u1A16\u1A20-\u1A54\u1AA7\u1B05-\u1B33\u1B45-\u1B4C\u1B83-\u1BA0\u1BAE\u1BAF\u1BBA-\u1BE5\u1C00-\u1C23\u1C4D-\u1C4F\u1C5A-\u1C7D\u1C80-\u1C8A\u1C90-\u1CBA\u1CBD-\u1CBF\u1CE9-\u1CEC\u1CEE-\u1CF3\u1CF5\u1CF6\u1CFA\u1D00-\u1DBF\u1E00-\u1F15\u1F18-\u1F1D\u1F20-\u1F45\u1F48-\u1F4D\u1F50-\u1F57\u1F59\u1F5B\u1F5D\u1F5F-\u1F7D\u1F80-\u1FB4\u1FB6-\u1FBC\u1FBE\u1FC2-\u1FC4\u1FC6-\u1FCC\u1FD0-\u1FD3\u1FD6-\u1FDB\u1FE0-\u1FEC\u1FF2-\u1FF4\u1FF6-\u1FFC\u2071\u207F\u2090-\u209C\u2102\u2107\u210A-\u2113\u2115\u2119-\u211D\u2124\u2126\u2128\u212A-\u212D\u212F-\u2139\u213C-\u213F\u2145-\u2149\u214E\u2183\u2184\u2C00-\u2CE4\u2CEB-\u2CEE\u2CF2\u2CF3\u2D00-\u2D25\u2D27\u2D2D\u2D30-\u2D67\u2D6F\u2D80-\u2D96\u2DA0-\u2DA6\u2DA8-\u2DAE\u2DB0-\u2DB6\u2DB8-\u2DBE\u2DC0-\u2DC6\u2DC8-\u2DCE\u2DD0-\u2DD6\u2DD8-\u2DDE\u2E2F\u3005\u3006\u3031-\u3035\u303B\u303C\u3041-\u3096\u309D-\u309F\u30A1-\u30FA\u30FC-\u30FF\u3105-\u312F\u3131-\u318E\u31A0-\u31BF\u31F0-\u31FF\u3400-\u4DBF\u4E00-\uA48C\uA4D0-\uA4FD\uA500-\uA60C\uA610-\uA61F\uA62A\uA62B\uA640-\uA66E\uA67F-\uA69D\uA6A0-\uA6E5\uA717-\uA71F\uA722-\uA788\uA78B-\uA7DC\uA7F1-\uA801\uA803-\uA805\uA807-\uA80A\uA80C-\uA822\uA840-\uA873\uA882-\uA8B3\uA8F2-\uA8F7\uA8FB\uA8FD\uA8FE\uA90A-\uA925\uA930-\uA946\uA960-\uA97C\uA984-\uA9B2\uA9CF\uA9E0-\uA9E4\uA9E6-\uA9EF\uA9FA-\uA9FE\uAA00-\uAA28\uAA40-\uAA42\uAA44-\uAA4B\uAA60-\uAA76\uAA7A\uAA7E-\uAAAF\uAAB1\uAAB5\uAAB6\uAAB9-\uAABD\uAAC0\uAAC2\uAADB-\uAADD\uAAE0-\uAAEA\uAAF2-\uAAF4\uAB01-\uAB06\uAB09-\uAB0E\uAB11-\uAB16\uAB20-\uAB26\uAB28-\uAB2E\uAB30-\uAB5A\uAB5C-\uAB69\uAB70-\uABE2\uAC00-\uD7A3\uD7B0-\uD7C6\uD7CB-\uD7FB\uF900-\uFA6D\uFA70-\uFAD9\uFB00-\uFB06\uFB13-\uFB17\uFB1D\uFB1F-\uFB28\uFB2A-\uFB36\uFB38-\uFB3C\uFB3E\uFB40\uFB41\uFB43\uFB44\uFB46-\uFBB1\uFBD3-\uFD3D\uFD50-\uFD8F\uFD92-\uFDC7\uFDF0-\uFDFB\uFE70-\uFE74\uFE76-\uFEFC\uFF21-\uFF3A\uFF41-\uFF5A\uFF66-\uFFBE\uFFC2-\uFFC7\uFFCA-\uFFCF\uFFD2-\uFFD7\uFFDA-\uFFDC]|\uD800[\uDC00-\uDC0B\uDC0D-\uDC26\uDC28-\uDC3A\uDC3C\uDC3D\uDC3F-\uDC4D\uDC50-\uDC5D\uDC80-\uDCFA\uDE80-\uDE9C\uDEA0-\uDED0\uDF00-\uDF1F\uDF2D-\uDF40\uDF42-\uDF49\uDF50-\uDF75\uDF80-\uDF9D\uDFA0-\uDFC3\uDFC8-\uDFCF]|\uD801[\uDC00-\uDC9D\uDCB0-\uDCD3\uDCD8-\uDCFB\uDD00-\uDD27\uDD30-\uDD63\uDD70-\uDD7A\uDD7C-\uDD8A\uDD8C-\uDD92\uDD94\uDD95\uDD97-\uDDA1\uDDA3-\uDDB1\uDDB3-\uDDB9\uDDBB\uDDBC\uDDC0-\uDDF3\uDE00-\uDF36\uDF40-\uDF55\uDF60-\uDF67\uDF80-\uDF85\uDF87-\uDFB0\uDFB2-\uDFBA]|\uD802[\uDC00-\uDC05\uDC08\uDC0A-\uDC35\uDC37\uDC38\uDC3C\uDC3F-\uDC55\uDC60-\uDC76\uDC80-\uDC9E\uDCE0-\uDCF2\uDCF4\uDCF5\uDD00-\uDD15\uDD20-\uDD39\uDD40-\uDD59\uDD80-\uDDB7\uDDBE\uDDBF\uDE00\uDE10-\uDE13\uDE15-\uDE17\uDE19-\uDE35\uDE60-\uDE7C\uDE80-\uDE9C\uDEC0-\uDEC7\uDEC9-\uDEE4\uDF00-\uDF35\uDF40-\uDF55\uDF60-\uDF72\uDF80-\uDF91]|\uD803[\uDC00-\uDC48\uDC80-\uDCB2\uDCC0-\uDCF2\uDD00-\uDD23\uDD4A-\uDD65\uDD6F-\uDD85\uDE80-\uDEA9\uDEB0\uDEB1\uDEC2-\uDEC7\uDF00-\uDF1C\uDF27\uDF30-\uDF45\uDF70-\uDF81\uDFB0-\uDFC4\uDFE0-\uDFF6]|\uD804[\uDC03-\uDC37\uDC71\uDC72\uDC75\uDC83-\uDCAF\uDCD0-\uDCE8\uDD03-\uDD26\uDD44\uDD47\uDD50-\uDD72\uDD76\uDD83-\uDDB2\uDDC1-\uDDC4\uDDDA\uDDDC\uDE00-\uDE11\uDE13-\uDE2B\uDE3F\uDE40\uDE80-\uDE86\uDE88\uDE8A-\uDE8D\uDE8F-\uDE9D\uDE9F-\uDEA8\uDEB0-\uDEDE\uDF05-\uDF0C\uDF0F\uDF10\uDF13-\uDF28\uDF2A-\uDF30\uDF32\uDF33\uDF35-\uDF39\uDF3D\uDF50\uDF5D-\uDF61\uDF80-\uDF89\uDF8B\uDF8E\uDF90-\uDFB5\uDFB7\uDFD1\uDFD3]|\uD805[\uDC00-\uDC34\uDC47-\uDC4A\uDC5F-\uDC61\uDC80-\uDCAF\uDCC4\uDCC5\uDCC7\uDD80-\uDDAE\uDDD8-\uDDDB\uDE00-\uDE2F\uDE44\uDE80-\uDEAA\uDEB8\uDF00-\uDF1A\uDF40-\uDF46]|\uD806[\uDC00-\uDC2B\uDCA0-\uDCDF\uDCFF-\uDD06\uDD09\uDD0C-\uDD13\uDD15\uDD16\uDD18-\uDD2F\uDD3F\uDD41\uDDA0-\uDDA7\uDDAA-\uDDD0\uDDE1\uDDE3\uDE00\uDE0B-\uDE32\uDE3A\uDE50\uDE5C-\uDE89\uDE9D\uDEB0-\uDEF8\uDFC0-\uDFE0]|\uD807[\uDC00-\uDC08\uDC0A-\uDC2E\uDC40\uDC72-\uDC8F\uDD00-\uDD06\uDD08\uDD09\uDD0B-\uDD30\uDD46\uDD60-\uDD65\uDD67\uDD68\uDD6A-\uDD89\uDD98\uDDB0-\uDDDB\uDEE0-\uDEF2\uDF02\uDF04-\uDF10\uDF12-\uDF33\uDFB0]|\uD808[\uDC00-\uDF99]|\uD809[\uDC80-\uDD43]|\uD80B[\uDF90-\uDFF0]|[\uD80C\uD80E\uD80F\uD81C-\uD822\uD840-\uD868\uD86A-\uD86D\uD86F-\uD872\uD874-\uD879\uD880-\uD883\uD885-\uD88C][\uDC00-\uDFFF]|\uD80D[\uDC00-\uDC2F\uDC41-\uDC46\uDC60-\uDFFF]|\uD810[\uDC00-\uDFFA]|\uD811[\uDC00-\uDE46]|\uD818[\uDD00-\uDD1D]|\uD81A[\uDC00-\uDE38\uDE40-\uDE5E\uDE70-\uDEBE\uDED0-\uDEED\uDF00-\uDF2F\uDF40-\uDF43\uDF63-\uDF77\uDF7D-\uDF8F]|\uD81B[\uDD40-\uDD6C\uDE40-\uDE7F\uDEA0-\uDEB8\uDEBB-\uDED3\uDF00-\uDF4A\uDF50\uDF93-\uDF9F\uDFE0\uDFE1\uDFE3\uDFF2\uDFF3]|\uD823[\uDC00-\uDCD5\uDCFF-\uDD1E\uDD80-\uDDF2]|\uD82B[\uDFF0-\uDFF3\uDFF5-\uDFFB\uDFFD\uDFFE]|\uD82C[\uDC00-\uDD22\uDD32\uDD50-\uDD52\uDD55\uDD64-\uDD67\uDD70-\uDEFB]|\uD82F[\uDC00-\uDC6A\uDC70-\uDC7C\uDC80-\uDC88\uDC90-\uDC99]|\uD835[\uDC00-\uDC54\uDC56-\uDC9C\uDC9E\uDC9F\uDCA2\uDCA5\uDCA6\uDCA9-\uDCAC\uDCAE-\uDCB9\uDCBB\uDCBD-\uDCC3\uDCC5-\uDD05\uDD07-\uDD0A\uDD0D-\uDD14\uDD16-\uDD1C\uDD1E-\uDD39\uDD3B-\uDD3E\uDD40-\uDD44\uDD46\uDD4A-\uDD50\uDD52-\uDEA5\uDEA8-\uDEC0\uDEC2-\uDEDA\uDEDC-\uDEFA\uDEFC-\uDF14\uDF16-\uDF34\uDF36-\uDF4E\uDF50-\uDF6E\uDF70-\uDF88\uDF8A-\uDFA8\uDFAA-\uDFC2\uDFC4-\uDFCB]|\uD837[\uDF00-\uDF1E\uDF25-\uDF2A]|\uD838[\uDC30-\uDC6D\uDD00-\uDD2C\uDD37-\uDD3D\uDD4E\uDE90-\uDEAD\uDEC0-\uDEEB]|\uD839[\uDCD0-\uDCEB\uDDD0-\uDDED\uDDF0\uDEC0-\uDEDE\uDEE0-\uDEE2\uDEE4\uDEE5\uDEE7-\uDEED\uDEF0-\uDEF4\uDEFE\uDEFF\uDFE0-\uDFE6\uDFE8-\uDFEB\uDFED\uDFEE\uDFF0-\uDFFE]|\uD83A[\uDC00-\uDCC4\uDD00-\uDD43\uDD4B]|\uD83B[\uDE00-\uDE03\uDE05-\uDE1F\uDE21\uDE22\uDE24\uDE27\uDE29-\uDE32\uDE34-\uDE37\uDE39\uDE3B\uDE42\uDE47\uDE49\uDE4B\uDE4D-\uDE4F\uDE51\uDE52\uDE54\uDE57\uDE59\uDE5B\uDE5D\uDE5F\uDE61\uDE62\uDE64\uDE67-\uDE6A\uDE6C-\uDE72\uDE74-\uDE77\uDE79-\uDE7C\uDE7E\uDE80-\uDE89\uDE8B-\uDE9B\uDEA1-\uDEA3\uDEA5-\uDEA9\uDEAB-\uDEBB]|\uD869[\uDC00-\uDEDF\uDF00-\uDFFF]|\uD86E[\uDC00-\uDC1D\uDC20-\uDFFF]|\uD873[\uDC00-\uDEAD\uDEB0-\uDFFF]|\uD87A[\uDC00-\uDFE0\uDFF0-\uDFFF]|\uD87B[\uDC00-\uDE5D]|\uD87E[\uDC00-\uDE1D]|\uD884[\uDC00-\uDF4A\uDF50-\uDFFF]|\uD88D[\uDC00-\uDC79])(?:[0-9A-Za-z\xAA\xB5\xBA\xC0-\xD6\xD8-\xF6\xF8-\u02C1\u02C6-\u02D1\u02E0-\u02E4\u02EC\u02EE\u0370-\u0374\u0376\u0377\u037A-\u037D\u037F\u0386\u0388-\u038A\u038C\u038E-\u03A1\u03A3-\u03F5\u03F7-\u0481\u048A-\u052F\u0531-\u0556\u0559\u0560-\u0588\u05D0-\u05EA\u05EF-\u05F2\u0620-\u064A\u066E\u066F\u0671-\u06D3\u06D5\u06E5\u06E6\u06EE\u06EF\u06FA-\u06FC\u06FF\u0710\u0712-\u072F\u074D-\u07A5\u07B1\u07CA-\u07EA\u07F4\u07F5\u07FA\u0800-\u0815\u081A\u0824\u0828\u0840-\u0858\u0860-\u086A\u0870-\u0887\u0889-\u088F\u08A0-\u08C9\u0904-\u0939\u093D\u0950\u0958-\u0961\u0971-\u0980\u0985-\u098C\u098F\u0990\u0993-\u09A8\u09AA-\u09B0\u09B2\u09B6-\u09B9\u09BD\u09CE\u09DC\u09DD\u09DF-\u09E1\u09F0\u09F1\u09FC\u0A05-\u0A0A\u0A0F\u0A10\u0A13-\u0A28\u0A2A-\u0A30\u0A32\u0A33\u0A35\u0A36\u0A38\u0A39\u0A59-\u0A5C\u0A5E\u0A72-\u0A74\u0A85-\u0A8D\u0A8F-\u0A91\u0A93-\u0AA8\u0AAA-\u0AB0\u0AB2\u0AB3\u0AB5-\u0AB9\u0ABD\u0AD0\u0AE0\u0AE1\u0AF9\u0B05-\u0B0C\u0B0F\u0B10\u0B13-\u0B28\u0B2A-\u0B30\u0B32\u0B33\u0B35-\u0B39\u0B3D\u0B5C\u0B5D\u0B5F-\u0B61\u0B71\u0B83\u0B85-\u0B8A\u0B8E-\u0B90\u0B92-\u0B95\u0B99\u0B9A\u0B9C\u0B9E\u0B9F\u0BA3\u0BA4\u0BA8-\u0BAA\u0BAE-\u0BB9\u0BD0\u0C05-\u0C0C\u0C0E-\u0C10\u0C12-\u0C28\u0C2A-\u0C39\u0C3D\u0C58-\u0C5A\u0C5C\u0C5D\u0C60\u0C61\u0C80\u0C85-\u0C8C\u0C8E-\u0C90\u0C92-\u0CA8\u0CAA-\u0CB3\u0CB5-\u0CB9\u0CBD\u0CDC-\u0CDE\u0CE0\u0CE1\u0CF1\u0CF2\u0D04-\u0D0C\u0D0E-\u0D10\u0D12-\u0D3A\u0D3D\u0D4E\u0D54-\u0D56\u0D5F-\u0D61\u0D7A-\u0D7F\u0D85-\u0D96\u0D9A-\u0DB1\u0DB3-\u0DBB\u0DBD\u0DC0-\u0DC6\u0E01-\u0E30\u0E32\u0E33\u0E40-\u0E46\u0E81\u0E82\u0E84\u0E86-\u0E8A\u0E8C-\u0EA3\u0EA5\u0EA7-\u0EB0\u0EB2\u0EB3\u0EBD\u0EC0-\u0EC4\u0EC6\u0EDC-\u0EDF\u0F00\u0F40-\u0F47\u0F49-\u0F6C\u0F88-\u0F8C\u1000-\u102A\u103F\u1050-\u1055\u105A-\u105D\u1061\u1065\u1066\u106E-\u1070\u1075-\u1081\u108E\u10A0-\u10C5\u10C7\u10CD\u10D0-\u10FA\u10FC-\u1248\u124A-\u124D\u1250-\u1256\u1258\u125A-\u125D\u1260-\u1288\u128A-\u128D\u1290-\u12B0\u12B2-\u12B5\u12B8-\u12BE\u12C0\u12C2-\u12C5\u12C8-\u12D6\u12D8-\u1310\u1312-\u1315\u1318-\u135A\u1380-\u138F\u13A0-\u13F5\u13F8-\u13FD\u1401-\u166C\u166F-\u167F\u1681-\u169A\u16A0-\u16EA\u16F1-\u16F8\u1700-\u1711\u171F-\u1731\u1740-\u1751\u1760-\u176C\u176E-\u1770\u1780-\u17B3\u17D7\u17DC\u1820-\u1878\u1880-\u1884\u1887-\u18A8\u18AA\u18B0-\u18F5\u1900-\u191E\u1950-\u196D\u1970-\u1974\u1980-\u19AB\u19B0-\u19C9\u1A00-\u1A16\u1A20-\u1A54\u1AA7\u1B05-\u1B33\u1B45-\u1B4C\u1B83-\u1BA0\u1BAE\u1BAF\u1BBA-\u1BE5\u1C00-\u1C23\u1C4D-\u1C4F\u1C5A-\u1C7D\u1C80-\u1C8A\u1C90-\u1CBA\u1CBD-\u1CBF\u1CE9-\u1CEC\u1CEE-\u1CF3\u1CF5\u1CF6\u1CFA\u1D00-\u1DBF\u1E00-\u1F15\u1F18-\u1F1D\u1F20-\u1F45\u1F48-\u1F4D\u1F50-\u1F57\u1F59\u1F5B\u1F5D\u1F5F-\u1F7D\u1F80-\u1FB4\u1FB6-\u1FBC\u1FBE\u1FC2-\u1FC4\u1FC6-\u1FCC\u1FD0-\u1FD3\u1FD6-\u1FDB\u1FE0-\u1FEC\u1FF2-\u1FF4\u1FF6-\u1FFC\u2071\u207F\u2090-\u209C\u2102\u2107\u210A-\u2113\u2115\u2119-\u211D\u2124\u2126\u2128\u212A-\u212D\u212F-\u2139\u213C-\u213F\u2145-\u2149\u214E\u2183\u2184\u2C00-\u2CE4\u2CEB-\u2CEE\u2CF2\u2CF3\u2D00-\u2D25\u2D27\u2D2D\u2D30-\u2D67\u2D6F\u2D80-\u2D96\u2DA0-\u2DA6\u2DA8-\u2DAE\u2DB0-\u2DB6\u2DB8-\u2DBE\u2DC0-\u2DC6\u2DC8-\u2DCE\u2DD0-\u2DD6\u2DD8-\u2DDE\u2E2F\u3005\u3006\u3031-\u3035\u303B\u303C\u3041-\u3096\u309D-\u309F\u30A1-\u30FA\u30FC-\u30FF\u3105-\u312F\u3131-\u318E\u31A0-\u31BF\u31F0-\u31FF\u3400-\u4DBF\u4E00-\uA48C\uA4D0-\uA4FD\uA500-\uA60C\uA610-\uA61F\uA62A\uA62B\uA640-\uA66E\uA67F-\uA69D\uA6A0-\uA6E5\uA717-\uA71F\uA722-\uA788\uA78B-\uA7DC\uA7F1-\uA801\uA803-\uA805\uA807-\uA80A\uA80C-\uA822\uA840-\uA873\uA882-\uA8B3\uA8F2-\uA8F7\uA8FB\uA8FD\uA8FE\uA90A-\uA925\uA930-\uA946\uA960-\uA97C\uA984-\uA9B2\uA9CF\uA9E0-\uA9E4\uA9E6-\uA9EF\uA9FA-\uA9FE\uAA00-\uAA28\uAA40-\uAA42\uAA44-\uAA4B\uAA60-\uAA76\uAA7A\uAA7E-\uAAAF\uAAB1\uAAB5\uAAB6\uAAB9-\uAABD\uAAC0\uAAC2\uAADB-\uAADD\uAAE0-\uAAEA\uAAF2-\uAAF4\uAB01-\uAB06\uAB09-\uAB0E\uAB11-\uAB16\uAB20-\uAB26\uAB28-\uAB2E\uAB30-\uAB5A\uAB5C-\uAB69\uAB70-\uABE2\uAC00-\uD7A3\uD7B0-\uD7C6\uD7CB-\uD7FB\uF900-\uFA6D\uFA70-\uFAD9\uFB00-\uFB06\uFB13-\uFB17\uFB1D\uFB1F-\uFB28\uFB2A-\uFB36\uFB38-\uFB3C\uFB3E\uFB40\uFB41\uFB43\uFB44\uFB46-\uFBB1\uFBD3-\uFD3D\uFD50-\uFD8F\uFD92-\uFDC7\uFDF0-\uFDFB\uFE70-\uFE74\uFE76-\uFEFC\uFF21-\uFF3A\uFF41-\uFF5A\uFF66-\uFFBE\uFFC2-\uFFC7\uFFCA-\uFFCF\uFFD2-\uFFD7\uFFDA-\uFFDC]|\uD800[\uDC00-\uDC0B\uDC0D-\uDC26\uDC28-\uDC3A\uDC3C\uDC3D\uDC3F-\uDC4D\uDC50-\uDC5D\uDC80-\uDCFA\uDE80-\uDE9C\uDEA0-\uDED0\uDF00-\uDF1F\uDF2D-\uDF40\uDF42-\uDF49\uDF50-\uDF75\uDF80-\uDF9D\uDFA0-\uDFC3\uDFC8-\uDFCF]|\uD801[\uDC00-\uDC9D\uDCB0-\uDCD3\uDCD8-\uDCFB\uDD00-\uDD27\uDD30-\uDD63\uDD70-\uDD7A\uDD7C-\uDD8A\uDD8C-\uDD92\uDD94\uDD95\uDD97-\uDDA1\uDDA3-\uDDB1\uDDB3-\uDDB9\uDDBB\uDDBC\uDDC0-\uDDF3\uDE00-\uDF36\uDF40-\uDF55\uDF60-\uDF67\uDF80-\uDF85\uDF87-\uDFB0\uDFB2-\uDFBA]|\uD802[\uDC00-\uDC05\uDC08\uDC0A-\uDC35\uDC37\uDC38\uDC3C\uDC3F-\uDC55\uDC60-\uDC76\uDC80-\uDC9E\uDCE0-\uDCF2\uDCF4\uDCF5\uDD00-\uDD15\uDD20-\uDD39\uDD40-\uDD59\uDD80-\uDDB7\uDDBE\uDDBF\uDE00\uDE10-\uDE13\uDE15-\uDE17\uDE19-\uDE35\uDE60-\uDE7C\uDE80-\uDE9C\uDEC0-\uDEC7\uDEC9-\uDEE4\uDF00-\uDF35\uDF40-\uDF55\uDF60-\uDF72\uDF80-\uDF91]|\uD803[\uDC00-\uDC48\uDC80-\uDCB2\uDCC0-\uDCF2\uDD00-\uDD23\uDD4A-\uDD65\uDD6F-\uDD85\uDE80-\uDEA9\uDEB0\uDEB1\uDEC2-\uDEC7\uDF00-\uDF1C\uDF27\uDF30-\uDF45\uDF70-\uDF81\uDFB0-\uDFC4\uDFE0-\uDFF6]|\uD804[\uDC03-\uDC37\uDC71\uDC72\uDC75\uDC83-\uDCAF\uDCD0-\uDCE8\uDD03-\uDD26\uDD44\uDD47\uDD50-\uDD72\uDD76\uDD83-\uDDB2\uDDC1-\uDDC4\uDDDA\uDDDC\uDE00-\uDE11\uDE13-\uDE2B\uDE3F\uDE40\uDE80-\uDE86\uDE88\uDE8A-\uDE8D\uDE8F-\uDE9D\uDE9F-\uDEA8\uDEB0-\uDEDE\uDF05-\uDF0C\uDF0F\uDF10\uDF13-\uDF28\uDF2A-\uDF30\uDF32\uDF33\uDF35-\uDF39\uDF3D\uDF50\uDF5D-\uDF61\uDF80-\uDF89\uDF8B\uDF8E\uDF90-\uDFB5\uDFB7\uDFD1\uDFD3]|\uD805[\uDC00-\uDC34\uDC47-\uDC4A\uDC5F-\uDC61\uDC80-\uDCAF\uDCC4\uDCC5\uDCC7\uDD80-\uDDAE\uDDD8-\uDDDB\uDE00-\uDE2F\uDE44\uDE80-\uDEAA\uDEB8\uDF00-\uDF1A\uDF40-\uDF46]|\uD806[\uDC00-\uDC2B\uDCA0-\uDCDF\uDCFF-\uDD06\uDD09\uDD0C-\uDD13\uDD15\uDD16\uDD18-\uDD2F\uDD3F\uDD41\uDDA0-\uDDA7\uDDAA-\uDDD0\uDDE1\uDDE3\uDE00\uDE0B-\uDE32\uDE3A\uDE50\uDE5C-\uDE89\uDE9D\uDEB0-\uDEF8\uDFC0-\uDFE0]|\uD807[\uDC00-\uDC08\uDC0A-\uDC2E\uDC40\uDC72-\uDC8F\uDD00-\uDD06\uDD08\uDD09\uDD0B-\uDD30\uDD46\uDD60-\uDD65\uDD67\uDD68\uDD6A-\uDD89\uDD98\uDDB0-\uDDDB\uDEE0-\uDEF2\uDF02\uDF04-\uDF10\uDF12-\uDF33\uDFB0]|\uD808[\uDC00-\uDF99]|\uD809[\uDC80-\uDD43]|\uD80B[\uDF90-\uDFF0]|[\uD80C\uD80E\uD80F\uD81C-\uD822\uD840-\uD868\uD86A-\uD86D\uD86F-\uD872\uD874-\uD879\uD880-\uD883\uD885-\uD88C][\uDC00-\uDFFF]|\uD80D[\uDC00-\uDC2F\uDC41-\uDC46\uDC60-\uDFFF]|\uD810[\uDC00-\uDFFA]|\uD811[\uDC00-\uDE46]|\uD818[\uDD00-\uDD1D]|\uD81A[\uDC00-\uDE38\uDE40-\uDE5E\uDE70-\uDEBE\uDED0-\uDEED\uDF00-\uDF2F\uDF40-\uDF43\uDF63-\uDF77\uDF7D-\uDF8F]|\uD81B[\uDD40-\uDD6C\uDE40-\uDE7F\uDEA0-\uDEB8\uDEBB-\uDED3\uDF00-\uDF4A\uDF50\uDF93-\uDF9F\uDFE0\uDFE1\uDFE3\uDFF2\uDFF3]|\uD823[\uDC00-\uDCD5\uDCFF-\uDD1E\uDD80-\uDDF2]|\uD82B[\uDFF0-\uDFF3\uDFF5-\uDFFB\uDFFD\uDFFE]|\uD82C[\uDC00-\uDD22\uDD32\uDD50-\uDD52\uDD55\uDD64-\uDD67\uDD70-\uDEFB]|\uD82F[\uDC00-\uDC6A\uDC70-\uDC7C\uDC80-\uDC88\uDC90-\uDC99]|\uD835[\uDC00-\uDC54\uDC56-\uDC9C\uDC9E\uDC9F\uDCA2\uDCA5\uDCA6\uDCA9-\uDCAC\uDCAE-\uDCB9\uDCBB\uDCBD-\uDCC3\uDCC5-\uDD05\uDD07-\uDD0A\uDD0D-\uDD14\uDD16-\uDD1C\uDD1E-\uDD39\uDD3B-\uDD3E\uDD40-\uDD44\uDD46\uDD4A-\uDD50\uDD52-\uDEA5\uDEA8-\uDEC0\uDEC2-\uDEDA\uDEDC-\uDEFA\uDEFC-\uDF14\uDF16-\uDF34\uDF36-\uDF4E\uDF50-\uDF6E\uDF70-\uDF88\uDF8A-\uDFA8\uDFAA-\uDFC2\uDFC4-\uDFCB]|\uD837[\uDF00-\uDF1E\uDF25-\uDF2A]|\uD838[\uDC30-\uDC6D\uDD00-\uDD2C\uDD37-\uDD3D\uDD4E\uDE90-\uDEAD\uDEC0-\uDEEB]|\uD839[\uDCD0-\uDCEB\uDDD0-\uDDED\uDDF0\uDEC0-\uDEDE\uDEE0-\uDEE2\uDEE4\uDEE5\uDEE7-\uDEED\uDEF0-\uDEF4\uDEFE\uDEFF\uDFE0-\uDFE6\uDFE8-\uDFEB\uDFED\uDFEE\uDFF0-\uDFFE]|\uD83A[\uDC00-\uDCC4\uDD00-\uDD43\uDD4B]|\uD83B[\uDE00-\uDE03\uDE05-\uDE1F\uDE21\uDE22\uDE24\uDE27\uDE29-\uDE32\uDE34-\uDE37\uDE39\uDE3B\uDE42\uDE47\uDE49\uDE4B\uDE4D-\uDE4F\uDE51\uDE52\uDE54\uDE57\uDE59\uDE5B\uDE5D\uDE5F\uDE61\uDE62\uDE64\uDE67-\uDE6A\uDE6C-\uDE72\uDE74-\uDE77\uDE79-\uDE7C\uDE7E\uDE80-\uDE89\uDE8B-\uDE9B\uDEA1-\uDEA3\uDEA5-\uDEA9\uDEAB-\uDEBB]|\uD869[\uDC00-\uDEDF\uDF00-\uDFFF]|\uD86E[\uDC00-\uDC1D\uDC20-\uDFFF]|\uD873[\uDC00-\uDEAD\uDEB0-\uDFFF]|\uD87A[\uDC00-\uDFE0\uDFF0-\uDFFF]|\uD87B[\uDC00-\uDE5D]|\uD87E[\uDC00-\uDE1D]|\uD884[\uDC00-\uDF4A\uDF50-\uDFFF]|\uD88D[\uDC00-\uDC79])*$/.test(s)
    },
    {
      name: "string",
      test: isString
    },
    {
      name: "Chain",
      test: isChain
    },
    {
      name: "Array",
      test: isArray
    },
    {
      name: "Matrix",
      test: isMatrix
    },
    {
      name: "DenseMatrix",
      test: isDenseMatrix
    },
    {
      name: "SparseMatrix",
      test: isSparseMatrix
    },
    {
      name: "Range",
      test: isRange
    },
    {
      name: "Index",
      test: isIndex
    },
    {
      name: "boolean",
      test: isBoolean
    },
    {
      name: "ResultSet",
      test: isResultSet
    },
    {
      name: "Help",
      test: isHelp
    },
    {
      name: "function",
      test: isFunction
    },
    {
      name: "Date",
      test: isDate
    },
    {
      name: "RegExp",
      test: isRegExp
    },
    {
      name: "null",
      test: isNull
    },
    {
      name: "undefined",
      test: isUndefined
    },
    {
      name: "AccessorNode",
      test: isAccessorNode
    },
    {
      name: "ArrayNode",
      test: isArrayNode
    },
    {
      name: "AssignmentNode",
      test: isAssignmentNode
    },
    {
      name: "BlockNode",
      test: isBlockNode
    },
    {
      name: "ConditionalNode",
      test: isConditionalNode
    },
    {
      name: "ConstantNode",
      test: isConstantNode
    },
    {
      name: "FunctionNode",
      test: isFunctionNode
    },
    {
      name: "FunctionAssignmentNode",
      test: isFunctionAssignmentNode
    },
    {
      name: "IndexNode",
      test: isIndexNode
    },
    {
      name: "Node",
      test: isNode
    },
    {
      name: "ObjectNode",
      test: isObjectNode
    },
    {
      name: "OperatorNode",
      test: isOperatorNode
    },
    {
      name: "ParenthesisNode",
      test: isParenthesisNode
    },
    {
      name: "RangeNode",
      test: isRangeNode
    },
    {
      name: "RelationalNode",
      test: isRelationalNode
    },
    {
      name: "SymbolNode",
      test: isSymbolNode
    },
    {
      name: "Map",
      test: isMap
    },
    {
      name: "Object",
      test: isObject2
    }
    // order 'Object' last, it matches on other classes too
  ]);
  typed.addConversions([{
    from: "number",
    to: "BigNumber",
    convert: function convert(x) {
      if (!BigNumber) {
        throwNoBignumber(x);
      }
      if (digits(x) > 15) {
        throw new TypeError("Cannot implicitly convert a number with >15 significant digits to BigNumber (value: " + x + "). Use function bignumber(x) to convert to BigNumber.");
      }
      return new BigNumber(x);
    }
  }, {
    from: "number",
    to: "Complex",
    convert: function convert(x) {
      if (!Complex) {
        throwNoComplex(x);
      }
      return new Complex(x, 0);
    }
  }, {
    from: "BigNumber",
    to: "Complex",
    convert: function convert(x) {
      if (!Complex) {
        throwNoComplex(x);
      }
      return new Complex(x.toNumber(), 0);
    }
  }, {
    from: "bigint",
    to: "number",
    convert: function convert(x) {
      if (x > Number.MAX_SAFE_INTEGER) {
        throw new TypeError("Cannot implicitly convert bigint to number: value exceeds the max safe integer value (value: " + x + ")");
      }
      return Number(x);
    }
  }, {
    from: "bigint",
    to: "BigNumber",
    convert: function convert(x) {
      if (!BigNumber) {
        throwNoBignumber(x);
      }
      return new BigNumber(x.toString());
    }
  }, {
    from: "bigint",
    to: "Fraction",
    convert: function convert(x) {
      if (!Fraction) {
        throwNoFraction(x);
      }
      return new Fraction(x);
    }
  }, {
    from: "Fraction",
    to: "BigNumber",
    convert: function convert(x) {
      throw new TypeError("Cannot implicitly convert a Fraction to BigNumber or vice versa. Use function bignumber(x) to convert to BigNumber or fraction(x) to convert to Fraction.");
    }
  }, {
    from: "Fraction",
    to: "Complex",
    convert: function convert(x) {
      if (!Complex) {
        throwNoComplex(x);
      }
      return new Complex(x.valueOf(), 0);
    }
  }, {
    from: "number",
    to: "Fraction",
    convert: function convert(x) {
      if (!Fraction) {
        throwNoFraction(x);
      }
      var f = new Fraction(x);
      if (f.valueOf() !== x) {
        throw new TypeError("Cannot implicitly convert a number to a Fraction when there will be a loss of precision (value: " + x + "). Use function fraction(x) to convert to Fraction.");
      }
      return f;
    }
  }, {
    // FIXME: add conversion from Fraction to number, for example for `sqrt(fraction(1,3))`
    //  from: 'Fraction',
    //  to: 'number',
    //  convert: function (x) {
    //    return x.valueOf()
    //  }
    // }, {
    from: "string",
    to: "number",
    convert: function convert(x) {
      var n = Number(x);
      if (isNaN(n)) {
        throw new Error('Cannot convert "' + x + '" to a number');
      }
      return n;
    }
  }, {
    from: "string",
    to: "BigNumber",
    convert: function convert(x) {
      if (!BigNumber) {
        throwNoBignumber(x);
      }
      try {
        return new BigNumber(x);
      } catch (err) {
        throw new Error('Cannot convert "' + x + '" to BigNumber');
      }
    }
  }, {
    from: "string",
    to: "bigint",
    convert: function convert(x) {
      try {
        return BigInt(x);
      } catch (err) {
        throw new Error('Cannot convert "' + x + '" to BigInt');
      }
    }
  }, {
    from: "string",
    to: "Fraction",
    convert: function convert(x) {
      if (!Fraction) {
        throwNoFraction(x);
      }
      try {
        return new Fraction(x);
      } catch (err) {
        throw new Error('Cannot convert "' + x + '" to Fraction');
      }
    }
  }, {
    from: "string",
    to: "Complex",
    convert: function convert(x) {
      if (!Complex) {
        throwNoComplex(x);
      }
      try {
        return new Complex(x);
      } catch (err) {
        throw new Error('Cannot convert "' + x + '" to Complex');
      }
    }
  }, {
    from: "boolean",
    to: "number",
    convert: function convert(x) {
      return +x;
    }
  }, {
    from: "boolean",
    to: "BigNumber",
    convert: function convert(x) {
      if (!BigNumber) {
        throwNoBignumber(x);
      }
      return new BigNumber(+x);
    }
  }, {
    from: "boolean",
    to: "bigint",
    convert: function convert(x) {
      return BigInt(+x);
    }
  }, {
    from: "boolean",
    to: "Fraction",
    convert: function convert(x) {
      if (!Fraction) {
        throwNoFraction(x);
      }
      return new Fraction(+x);
    }
  }, {
    from: "boolean",
    to: "string",
    convert: function convert(x) {
      return String(x);
    }
  }, {
    from: "Array",
    to: "Matrix",
    convert: function convert(array2) {
      if (!DenseMatrix) {
        throwNoMatrix();
      }
      return new DenseMatrix(array2);
    }
  }, {
    from: "Matrix",
    to: "Array",
    convert: function convert(matrix) {
      return matrix.valueOf();
    }
  }]);
  typed.onMismatch = (name25, args, signatures) => {
    var usualError = typed.createError(name25, args, signatures);
    if (["wrongType", "mismatch"].includes(usualError.data.category) && args.length === 1 && isCollection(args[0]) && // check if the function can be unary:
    signatures.some((sig) => !sig.params.includes(","))) {
      var err = new TypeError("Function '".concat(name25, "' doesn't apply to matrices. To call it ") + "elementwise on a matrix 'M', try 'map(M, ".concat(name25, ")'."));
      err.data = usualError.data;
      throw err;
    }
    throw usualError;
  };
  typed.onMismatch = (name25, args, signatures) => {
    var usualError = typed.createError(name25, args, signatures);
    if (["wrongType", "mismatch"].includes(usualError.data.category) && args.length === 1 && isCollection(args[0]) && // check if the function can be unary:
    signatures.some((sig) => !sig.params.includes(","))) {
      var err = new TypeError("Function '".concat(name25, "' doesn't apply to matrices. To call it ") + "elementwise on a matrix 'M', try 'map(M, ".concat(name25, ")'."));
      err.data = usualError.data;
      throw err;
    }
    throw usualError;
  };
  return typed;
});
function throwNoBignumber(x) {
  throw new Error("Cannot convert value ".concat(x, " into a BigNumber: no class 'BigNumber' provided"));
}
function throwNoComplex(x) {
  throw new Error("Cannot convert value ".concat(x, " into a Complex number: no class 'Complex' provided"));
}
function throwNoMatrix() {
  throw new Error("Cannot convert array into a Matrix: no class 'DenseMatrix' provided");
}
function throwNoFraction(x) {
  throw new Error("Cannot convert value ".concat(x, " into a Fraction, no class 'Fraction' provided."));
}

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/type/resultset/ResultSet.js
var name = "ResultSet";
var dependencies2 = [];
var createResultSet = /* @__PURE__ */ factory(name, dependencies2, () => {
  function ResultSet(entries) {
    if (!(this instanceof ResultSet)) {
      throw new SyntaxError("Constructor must be called with the new operator");
    }
    this.entries = entries || [];
  }
  ResultSet.prototype.type = "ResultSet";
  ResultSet.prototype.isResultSet = true;
  ResultSet.prototype.valueOf = function() {
    return this.entries;
  };
  ResultSet.prototype.toString = function() {
    return "[" + this.entries.map(String).join(", ") + "]";
  };
  ResultSet.prototype.toJSON = function() {
    return {
      mathjs: "ResultSet",
      entries: this.entries
    };
  };
  ResultSet.fromJSON = function(json) {
    return new ResultSet(json.entries);
  };
  return ResultSet;
}, {
  isClass: true
});

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/utils/bignumber/formatter.js
function formatBigNumberToBase(n, base, size) {
  var BigNumberCtor = n.constructor;
  var big2 = new BigNumberCtor(2);
  var suffix = "";
  if (size) {
    if (size < 1) {
      throw new Error("size must be in greater than 0");
    }
    if (!isInteger2(size)) {
      throw new Error("size must be an integer");
    }
    if (n.greaterThan(big2.pow(size - 1).sub(1)) || n.lessThan(big2.pow(size - 1).mul(-1))) {
      throw new Error("Value must be in range [-2^".concat(size - 1, ", 2^").concat(size - 1, "-1]"));
    }
    if (!n.isInteger()) {
      throw new Error("Value must be an integer");
    }
    if (n.lessThan(0)) {
      n = n.add(big2.pow(size));
    }
    suffix = "i".concat(size);
  }
  switch (base) {
    case 2:
      return "".concat(n.toBinary()).concat(suffix);
    case 8:
      return "".concat(n.toOctal()).concat(suffix);
    case 16:
      return "".concat(n.toHexadecimal()).concat(suffix);
    default:
      throw new Error("Base ".concat(base, " not supported "));
  }
}
function format2(value, options) {
  if (typeof options === "function") {
    return options(value);
  }
  if (!value.isFinite()) {
    return value.isNaN() ? "NaN" : value.gt(0) ? "Infinity" : "-Infinity";
  }
  var {
    notation,
    precision,
    wordSize
  } = normalizeFormatOptions(options);
  switch (notation) {
    case "fixed":
      return toFixed2(value, precision);
    case "exponential":
      return toExponential2(value, precision);
    case "engineering":
      return toEngineering2(value, precision);
    case "bin":
      return formatBigNumberToBase(value, 2, wordSize);
    case "oct":
      return formatBigNumberToBase(value, 8, wordSize);
    case "hex":
      return formatBigNumberToBase(value, 16, wordSize);
    case "auto": {
      var lowerExp = _toNumberOrDefault2(options === null || options === void 0 ? void 0 : options.lowerExp, -3);
      var upperExp = _toNumberOrDefault2(options === null || options === void 0 ? void 0 : options.upperExp, 5);
      if (value.isZero()) return "0";
      var str;
      var rounded = value.toSignificantDigits(precision);
      var exp = rounded.e;
      if (exp >= lowerExp && exp < upperExp) {
        str = rounded.toFixed();
      } else {
        str = toExponential2(value, precision);
      }
      return str.replace(/((\.\d*?)(0+))($|e)/, function() {
        var digits2 = arguments[2];
        var e = arguments[4];
        return digits2 !== "." ? digits2 + e : e;
      });
    }
    default:
      throw new Error('Unknown notation "' + notation + '". Choose "auto", "exponential", "fixed", "bin", "oct", or "hex.');
  }
}
function toEngineering2(value, precision) {
  var e = value.e;
  var newExp = e % 3 === 0 ? e : e < 0 ? e - 3 - e % 3 : e - e % 3;
  var valueWithoutExp = value.mul(Math.pow(10, -newExp));
  var valueStr = valueWithoutExp.toPrecision(precision);
  if (valueStr.includes("e")) {
    var BigNumber = value.constructor;
    valueStr = new BigNumber(valueStr).toFixed();
  }
  return valueStr + "e" + (e >= 0 ? "+" : "") + newExp.toString();
}
function toExponential2(value, precision) {
  if (precision !== void 0) {
    return value.toExponential(precision - 1);
  } else {
    return value.toExponential();
  }
}
function toFixed2(value, precision) {
  return value.toFixed(precision);
}
function _toNumberOrDefault2(value, defaultValue) {
  if (isNumber(value)) {
    return value;
  } else if (isBigNumber(value)) {
    return value.toNumber();
  } else {
    return defaultValue;
  }
}

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/utils/string.js
function format3(value, options) {
  var result = _format(value, options);
  if (options && typeof options === "object" && "truncate" in options && result.length > options.truncate) {
    return result.substring(0, options.truncate - 3) + "...";
  }
  return result;
}
function _format(value, options) {
  if (typeof value === "number") {
    return format(value, options);
  }
  if (isBigNumber(value)) {
    return format2(value, options);
  }
  if (looksLikeFraction(value)) {
    if (!options || options.fraction !== "decimal") {
      return "".concat(value.s * value.n, "/").concat(value.d);
    } else {
      return value.toString();
    }
  }
  if (Array.isArray(value)) {
    return formatArray(value, options);
  }
  if (isString(value)) {
    return stringify(value);
  }
  if (typeof value === "function") {
    return value.syntax ? String(value.syntax) : "function";
  }
  if (value && typeof value === "object") {
    if (typeof value.format === "function") {
      return value.format(options);
    } else if (value && value.toString(options) !== {}.toString()) {
      return value.toString(options);
    } else {
      var entries = Object.keys(value).map((key) => {
        return stringify(key) + ": " + format3(value[key], options);
      });
      return "{" + entries.join(", ") + "}";
    }
  }
  return String(value);
}
function stringify(value) {
  var text = String(value);
  var escaped = "";
  var i = 0;
  while (i < text.length) {
    var c = text.charAt(i);
    escaped += c in controlCharacters ? controlCharacters[c] : c;
    i++;
  }
  return '"' + escaped + '"';
}
var controlCharacters = {
  '"': '\\"',
  "\\": "\\\\",
  "\b": "\\b",
  "\f": "\\f",
  "\n": "\\n",
  "\r": "\\r",
  "	": "\\t"
};
function escape(value) {
  var text = String(value);
  text = text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/'/g, "&#39;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return text;
}
function formatArray(array2, options) {
  if (Array.isArray(array2)) {
    var str = "[";
    var len = array2.length;
    for (var i = 0; i < len; i++) {
      if (i !== 0) {
        str += ", ";
      }
      str += formatArray(array2[i], options);
    }
    str += "]";
    return str;
  } else {
    return format3(array2, options);
  }
}
function looksLikeFraction(value) {
  return value && typeof value === "object" && typeof value.s === "bigint" && typeof value.n === "bigint" && typeof value.d === "bigint" || false;
}

// node_modules/.pnpm/@babel+runtime@7.29.7/node_modules/@babel/runtime/helpers/esm/typeof.js
function _typeof(o) {
  "@babel/helpers - typeof";
  return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(o2) {
    return typeof o2;
  } : function(o2) {
    return o2 && "function" == typeof Symbol && o2.constructor === Symbol && o2 !== Symbol.prototype ? "symbol" : typeof o2;
  }, _typeof(o);
}

// node_modules/.pnpm/@babel+runtime@7.29.7/node_modules/@babel/runtime/helpers/esm/toPrimitive.js
function toPrimitive(t, r) {
  if ("object" != _typeof(t) || !t) return t;
  var e = t[Symbol.toPrimitive];
  if (void 0 !== e) {
    var i = e.call(t, r || "default");
    if ("object" != _typeof(i)) return i;
    throw new TypeError("@@toPrimitive must return a primitive value.");
  }
  return ("string" === r ? String : Number)(t);
}

// node_modules/.pnpm/@babel+runtime@7.29.7/node_modules/@babel/runtime/helpers/esm/toPropertyKey.js
function toPropertyKey(t) {
  var i = toPrimitive(t, "string");
  return "symbol" == _typeof(i) ? i : i + "";
}

// node_modules/.pnpm/@babel+runtime@7.29.7/node_modules/@babel/runtime/helpers/esm/defineProperty.js
function _defineProperty(e, r, t) {
  return (r = toPropertyKey(r)) in e ? Object.defineProperty(e, r, {
    value: t,
    enumerable: true,
    configurable: true,
    writable: true
  }) : e[r] = t, e;
}

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/expression/operators.js
var properties = [{
  // assignment
  AssignmentNode: {},
  FunctionAssignmentNode: {}
}, {
  // conditional expression
  ConditionalNode: {
    latexLeftParens: false,
    latexRightParens: false,
    latexParens: false
    // conditionals don't need parentheses in LaTeX because
    // they are 2 dimensional
  }
}, {
  // logical or
  "OperatorNode:or": {
    op: "or",
    associativity: "left",
    associativeWith: []
  }
}, {
  // logical xor
  "OperatorNode:xor": {
    op: "xor",
    associativity: "left",
    associativeWith: []
  }
}, {
  // logical and
  "OperatorNode:and": {
    op: "and",
    associativity: "left",
    associativeWith: []
  }
}, {
  // bitwise or
  "OperatorNode:bitOr": {
    op: "|",
    associativity: "left",
    associativeWith: []
  }
}, {
  // bitwise xor
  "OperatorNode:bitXor": {
    op: "^|",
    associativity: "left",
    associativeWith: []
  }
}, {
  // bitwise and
  "OperatorNode:bitAnd": {
    op: "&",
    associativity: "left",
    associativeWith: []
  }
}, {
  // relational operators
  "OperatorNode:equal": {
    op: "==",
    associativity: "left",
    associativeWith: []
  },
  "OperatorNode:unequal": {
    op: "!=",
    associativity: "left",
    associativeWith: []
  },
  "OperatorNode:smaller": {
    op: "<",
    associativity: "left",
    associativeWith: []
  },
  "OperatorNode:larger": {
    op: ">",
    associativity: "left",
    associativeWith: []
  },
  "OperatorNode:smallerEq": {
    op: "<=",
    associativity: "left",
    associativeWith: []
  },
  "OperatorNode:largerEq": {
    op: ">=",
    associativity: "left",
    associativeWith: []
  },
  RelationalNode: {
    associativity: "left",
    associativeWith: []
  }
}, {
  // bitshift operators
  "OperatorNode:leftShift": {
    op: "<<",
    associativity: "left",
    associativeWith: []
  },
  "OperatorNode:rightArithShift": {
    op: ">>",
    associativity: "left",
    associativeWith: []
  },
  "OperatorNode:rightLogShift": {
    op: ">>>",
    associativity: "left",
    associativeWith: []
  }
}, {
  // unit conversion
  "OperatorNode:to": {
    op: "to",
    associativity: "left",
    associativeWith: []
  }
}, {
  // range
  RangeNode: {}
}, {
  // addition, subtraction
  "OperatorNode:add": {
    op: "+",
    associativity: "left",
    associativeWith: ["OperatorNode:add", "OperatorNode:subtract"]
  },
  "OperatorNode:subtract": {
    op: "-",
    associativity: "left",
    associativeWith: []
  }
}, {
  // multiply, divide, modulus
  "OperatorNode:multiply": {
    op: "*",
    associativity: "left",
    associativeWith: ["OperatorNode:multiply", "OperatorNode:divide", "Operator:dotMultiply", "Operator:dotDivide"]
  },
  "OperatorNode:divide": {
    op: "/",
    associativity: "left",
    associativeWith: [],
    latexLeftParens: false,
    latexRightParens: false,
    latexParens: false
    // fractions don't require parentheses because
    // they're 2 dimensional, so parens aren't needed
    // in LaTeX
  },
  "OperatorNode:dotMultiply": {
    op: ".*",
    associativity: "left",
    associativeWith: ["OperatorNode:multiply", "OperatorNode:divide", "OperatorNode:dotMultiply", "OperatorNode:doDivide"]
  },
  "OperatorNode:dotDivide": {
    op: "./",
    associativity: "left",
    associativeWith: []
  },
  "OperatorNode:mod": {
    op: "mod",
    associativity: "left",
    associativeWith: []
  }
}, {
  // Repeat multiplication for implicit multiplication
  "OperatorNode:multiply": {
    associativity: "left",
    associativeWith: ["OperatorNode:multiply", "OperatorNode:divide", "Operator:dotMultiply", "Operator:dotDivide"]
  }
}, {
  // unary prefix operators
  "OperatorNode:unaryPlus": {
    op: "+",
    associativity: "right"
  },
  "OperatorNode:unaryMinus": {
    op: "-",
    associativity: "right"
  },
  "OperatorNode:bitNot": {
    op: "~",
    associativity: "right"
  },
  "OperatorNode:not": {
    op: "not",
    associativity: "right"
  }
}, {
  // exponentiation
  "OperatorNode:pow": {
    op: "^",
    associativity: "right",
    associativeWith: [],
    latexRightParens: false
    // the exponent doesn't need parentheses in
    // LaTeX because it's 2 dimensional
    // (it's on top)
  },
  "OperatorNode:dotPow": {
    op: ".^",
    associativity: "right",
    associativeWith: []
  }
}, {
  // nullish coalescing
  "OperatorNode:nullish": {
    op: "??",
    associativity: "left",
    associativeWith: []
  }
}, {
  // factorial
  "OperatorNode:factorial": {
    op: "!",
    associativity: "left"
  }
}, {
  // matrix transpose
  "OperatorNode:ctranspose": {
    op: "'",
    associativity: "left"
  }
}];
function unwrapParen(_node, parenthesis) {
  if (!parenthesis || parenthesis !== "auto") return _node;
  var node = _node;
  while (isParenthesisNode(node)) node = node.content;
  return node;
}
function getPrecedence(_node, parenthesis, implicit, parent) {
  var node = _node;
  if (parenthesis !== "keep") {
    node = _node.getContent();
  }
  var identifier = node.getIdentifier();
  var precedence = null;
  for (var i = 0; i < properties.length; i++) {
    if (identifier in properties[i]) {
      precedence = i;
      break;
    }
  }
  if (identifier === "OperatorNode:multiply" && node.implicit && implicit !== "show") {
    var leftArg = unwrapParen(node.args[0], parenthesis);
    if (!(isConstantNode(leftArg) && parent && parent.getIdentifier() === "OperatorNode:divide" && rule2Node(unwrapParen(parent.args[0], parenthesis))) && !(leftArg.getIdentifier() === "OperatorNode:divide" && rule2Node(unwrapParen(leftArg.args[0], parenthesis)) && isConstantNode(unwrapParen(leftArg.args[1])))) {
      precedence += 1;
    }
  }
  return precedence;
}
function getAssociativity(_node, parenthesis) {
  var node = _node;
  if (parenthesis !== "keep") {
    node = _node.getContent();
  }
  var identifier = node.getIdentifier();
  var index = getPrecedence(node, parenthesis);
  if (index === null) {
    return null;
  }
  var property = properties[index][identifier];
  if (hasOwnProperty(property, "associativity")) {
    if (property.associativity === "left") {
      return "left";
    }
    if (property.associativity === "right") {
      return "right";
    }
    throw Error("'" + identifier + "' has the invalid associativity '" + property.associativity + "'.");
  }
  return null;
}
function isAssociativeWith(nodeA, nodeB, parenthesis) {
  var a = parenthesis !== "keep" ? nodeA.getContent() : nodeA;
  var b = parenthesis !== "keep" ? nodeA.getContent() : nodeB;
  var identifierA = a.getIdentifier();
  var identifierB = b.getIdentifier();
  var index = getPrecedence(a, parenthesis);
  if (index === null) {
    return null;
  }
  var property = properties[index][identifierA];
  if (hasOwnProperty(property, "associativeWith") && property.associativeWith instanceof Array) {
    for (var i = 0; i < property.associativeWith.length; i++) {
      if (property.associativeWith[i] === identifierB) {
        return true;
      }
    }
    return false;
  }
  return null;
}

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/error/IndexError.js
function IndexError(index, min, max) {
  if (!(this instanceof IndexError)) {
    throw new SyntaxError("Constructor must be called with the new operator");
  }
  this.index = index;
  if (arguments.length < 3) {
    this.min = 0;
    this.max = min;
  } else {
    this.min = min;
    this.max = max;
  }
  if (this.min !== void 0 && this.index < this.min) {
    this.message = "Index out of range (" + this.index + " < " + this.min + ")";
  } else if (this.max !== void 0 && this.index >= this.max) {
    this.message = "Index out of range (" + this.index + " > " + (this.max - 1) + ")";
  } else {
    this.message = "Index out of range (" + this.index + ")";
  }
  this.stack = new Error().stack;
}
IndexError.prototype = new RangeError();
IndexError.prototype.constructor = RangeError;
IndexError.prototype.name = "IndexError";
IndexError.prototype.isIndexError = true;

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/error/DimensionError.js
function DimensionError(actual, expected, relation) {
  if (!(this instanceof DimensionError)) {
    throw new SyntaxError("Constructor must be called with the new operator");
  }
  this.actual = actual;
  this.expected = expected;
  this.relation = relation;
  this.message = "Dimension mismatch (" + (Array.isArray(actual) ? "[" + actual.join(", ") + "]" : actual) + " " + (this.relation || "!=") + " " + (Array.isArray(expected) ? "[" + expected.join(", ") + "]" : expected) + ")";
  this.stack = new Error().stack;
}
DimensionError.prototype = new RangeError();
DimensionError.prototype.constructor = RangeError;
DimensionError.prototype.name = "DimensionError";
DimensionError.prototype.isDimensionError = true;

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/utils/array.js
function arraySize2(x) {
  var s = [];
  while (Array.isArray(x)) {
    s.push(x.length);
    x = x[0];
  }
  return s;
}
function map(array2, callback) {
  return Array.prototype.map.call(array2, callback);
}
function forEach(array2, callback) {
  Array.prototype.forEach.call(array2, callback);
}
function join(array2, separator) {
  return Array.prototype.join.call(array2, separator);
}
function deepMap(array2, callback) {
  var skipIndex = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : false;
  if (array2.length === 0) {
    return [];
  }
  if (skipIndex) {
    return recursiveMap(array2);
  }
  var index = [];
  return recursiveMapWithIndex(array2, 0);
  function recursiveMapWithIndex(value, depth) {
    if (Array.isArray(value)) {
      var N = value.length;
      var result = Array(N);
      for (var i = 0; i < N; i++) {
        index[depth] = i;
        result[i] = recursiveMapWithIndex(value[i], depth + 1);
      }
      return result;
    } else {
      return callback(value, index.slice(0, depth), array2);
    }
  }
  function recursiveMap(value) {
    if (Array.isArray(value)) {
      var N = value.length;
      var result = Array(N);
      for (var i = 0; i < N; i++) {
        result[i] = recursiveMap(value[i]);
      }
      return result;
    } else {
      return callback(value);
    }
  }
}

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/utils/collection.js
function deepMap2(array2, callback, skipZeros) {
  if (!skipZeros) {
    if (isMatrix(array2)) {
      return array2.map((x) => callback(x), false, true);
    } else {
      return deepMap(array2, callback, true);
    }
  }
  var skipZerosCallback = (x) => x === 0 ? x : callback(x);
  if (isMatrix(array2)) {
    return array2.map((x) => skipZerosCallback(x), false, true);
  } else {
    return deepMap(array2, skipZerosCallback, true);
  }
}

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/type/number.js
var name2 = "number";
var dependencies3 = ["typed"];
function getNonDecimalNumberParts(input) {
  var nonDecimalWithRadixMatch = input.match(/(0[box])([0-9a-fA-F]*)\.([0-9a-fA-F]*)/);
  if (nonDecimalWithRadixMatch) {
    var radix = {
      "0b": 2,
      "0o": 8,
      "0x": 16
    }[nonDecimalWithRadixMatch[1]];
    var integerPart = nonDecimalWithRadixMatch[2];
    var fractionalPart = nonDecimalWithRadixMatch[3];
    return {
      input,
      radix,
      integerPart,
      fractionalPart
    };
  } else {
    return null;
  }
}
function makeNumberFromNonDecimalParts(parts) {
  var n = parseInt(parts.integerPart, parts.radix);
  var f = 0;
  for (var i = 0; i < parts.fractionalPart.length; i++) {
    var digitValue = parseInt(parts.fractionalPart[i], parts.radix);
    f += digitValue / Math.pow(parts.radix, i + 1);
  }
  var result = n + f;
  if (isNaN(result)) {
    throw new SyntaxError('String "' + parts.input + '" is not a valid number');
  }
  return result;
}
var createNumber = /* @__PURE__ */ factory(name2, dependencies3, (_ref) => {
  var {
    typed
  } = _ref;
  var number3 = typed("number", {
    "": function _() {
      return 0;
    },
    number: function number4(x) {
      return x;
    },
    string: function string3(x) {
      if (x === "NaN") return NaN;
      var nonDecimalNumberParts = getNonDecimalNumberParts(x);
      if (nonDecimalNumberParts) {
        return makeNumberFromNonDecimalParts(nonDecimalNumberParts);
      }
      var size = 0;
      var wordSizeSuffixMatch = x.match(/(0[box][0-9a-fA-F]*)i([0-9]*)/);
      if (wordSizeSuffixMatch) {
        size = Number(wordSizeSuffixMatch[2]);
        x = wordSizeSuffixMatch[1];
      }
      var num2 = Number(x);
      if (isNaN(num2)) {
        throw new SyntaxError('String "' + x + '" is not a valid number');
      }
      if (wordSizeSuffixMatch) {
        if (num2 > 2 ** size - 1) {
          throw new SyntaxError('String "'.concat(x, '" is out of range'));
        }
        if (num2 >= 2 ** (size - 1)) {
          num2 = num2 - 2 ** size;
        }
      }
      return num2;
    },
    BigNumber: function BigNumber(x) {
      return x.toNumber();
    },
    bigint: function bigint2(x) {
      return Number(x);
    },
    Fraction: function Fraction(x) {
      return x.valueOf();
    },
    Unit: typed.referToSelf((self) => (x) => {
      var clone3 = x.clone();
      clone3.value = self(x.value);
      return clone3;
    }),
    null: function _null3(x) {
      return 0;
    },
    "Unit, string | Unit": function Unit_string__Unit(unit2, valuelessUnit) {
      return unit2.toNumber(valuelessUnit);
    },
    "Array | Matrix": typed.referToSelf((self) => (x) => deepMap2(x, self))
  });
  number3.fromJSON = function(json) {
    return parseFloat(json.value);
  };
  return number3;
});

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/expression/keywords.js
var keywords = /* @__PURE__ */ new Set(["end"]);

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/expression/node/Node.js
var name3 = "Node";
var dependencies4 = ["mathWithTransform"];
var createNode = /* @__PURE__ */ factory(name3, dependencies4, (_ref) => {
  var {
    mathWithTransform
  } = _ref;
  function _validateScope(scope) {
    for (var symbol of [...keywords]) {
      if (scope.has(symbol)) {
        throw new Error('Scope contains an illegal symbol, "' + symbol + '" is a reserved keyword');
      }
    }
  }
  class Node {
    get type() {
      return "Node";
    }
    get isNode() {
      return true;
    }
    /**
     * Evaluate the node
     * @param {Object} [scope]  Scope to read/write variables
     * @return {*}              Returns the result
     */
    evaluate(scope) {
      return this.compile().evaluate(scope);
    }
    /**
     * Compile the node into an optimized, evauatable JavaScript function
     * @return {{evaluate: function([Object])}} object
     *                Returns an object with a function 'evaluate',
     *                which can be invoked as expr.evaluate([scope: Object]),
     *                where scope is an optional object with
     *                variables.
     */
    compile() {
      var expr = this._compile(mathWithTransform, {});
      var args = {};
      var context = null;
      function evaluate(scope) {
        var s = createMap(scope);
        _validateScope(s);
        return expr(s, args, context);
      }
      return {
        evaluate
      };
    }
    /**
     * Compile a node into a JavaScript function.
     * This basically pre-calculates as much as possible and only leaves open
     * calculations which depend on a dynamic scope with variables.
     * @param {Object} math     Math.js namespace with functions and constants.
     * @param {Object} argNames An object with argument names as key and `true`
     *                          as value. Used in the SymbolNode to optimize
     *                          for arguments from user assigned functions
     *                          (see FunctionAssignmentNode) or special symbols
     *                          like `end` (see IndexNode).
     * @return {function} Returns a function which can be called like:
     *                        evalNode(scope: Object, args: Object, context: *)
     */
    _compile(math2, argNames) {
      throw new Error("Method _compile must be implemented by type " + this.type);
    }
    /**
     * Execute a callback for each of the child nodes of this node
     * @param {function(child: Node, path: string, parent: Node)} callback
     */
    forEach(callback) {
      throw new Error("Cannot run forEach on a Node interface");
    }
    /**
     * Create a new Node whose children are the results of calling the
     * provided callback function for each child of the original node.
     * @param {function(child: Node, path: string, parent: Node): Node} callback
     * @returns {OperatorNode} Returns a transformed copy of the node
     */
    map(callback) {
      throw new Error("Cannot run map on a Node interface");
    }
    /**
     * Validate whether an object is a Node, for use with map
     * @param {Node} node
     * @returns {Node} Returns the input if it's a node, else throws an Error
     * @protected
     */
    _ifNode(node) {
      if (!isNode(node)) {
        throw new TypeError("Callback function must return a Node");
      }
      return node;
    }
    /**
     * Recursively traverse all nodes in a node tree. Executes given callback for
     * this node and each of its child nodes.
     * @param {function(node: Node, path: string, parent: Node)} callback
     *          A callback called for every node in the node tree.
     */
    traverse(callback) {
      callback(this, null, null);
      function _traverse(node, callback2) {
        node.forEach(function(child, path, parent) {
          callback2(child, path, parent);
          _traverse(child, callback2);
        });
      }
      _traverse(this, callback);
    }
    /**
     * Recursively transform a node tree via a transform function.
     *
     * For example, to replace all nodes of type SymbolNode having name 'x' with
     * a ConstantNode with value 2:
     *
     *     const res = Node.transform(function (node, path, parent) {
     *       if (node && node.isSymbolNode) && (node.name === 'x')) {
     *         return new ConstantNode(2)
     *       }
     *       else {
     *         return node
     *       }
     *     })
     *
     * @param {function(node: Node, path: string, parent: Node) : Node} callback
     *          A mapping function accepting a node, and returning
     *          a replacement for the node or the original node. The "signature"
     *          of the callback must be:
     *          callback(node: Node, index: string, parent: Node) : Node
     * @return {Node} Returns the original node or its replacement
     */
    transform(callback) {
      function _transform(child, path, parent) {
        var replacement = callback(child, path, parent);
        if (replacement !== child) {
          return replacement;
        }
        return child.map(_transform);
      }
      return _transform(this, null, null);
    }
    /**
     * Find any node in the node tree matching given filter function. For
     * example, to find all nodes of type SymbolNode having name 'x':
     *
     *     const results = Node.filter(function (node) {
     *       return (node && node.isSymbolNode) && (node.name === 'x')
     *     })
     *
     * @param {function(node: Node, path: string, parent: Node) : Node} callback
     *            A test function returning true when a node matches, and false
     *            otherwise. Function signature:
     *            callback(node: Node, index: string, parent: Node) : boolean
     * @return {Node[]} nodes
     *            An array with nodes matching given filter criteria
     */
    filter(callback) {
      var nodes = [];
      this.traverse(function(node, path, parent) {
        if (callback(node, path, parent)) {
          nodes.push(node);
        }
      });
      return nodes;
    }
    /**
     * Create a shallow clone of this node
     * @return {Node}
     */
    clone() {
      throw new Error("Cannot clone a Node interface");
    }
    /**
     * Create a deep clone of this node
     * @return {Node}
     */
    cloneDeep() {
      return this.map(function(node) {
        return node.cloneDeep();
      });
    }
    /**
     * Deep compare this node with another node.
     * @param {Node} other
     * @return {boolean} Returns true when both nodes are of the same type and
     *                   contain the same values (as do their childs)
     */
    equals(other) {
      return other ? this.type === other.type && deepStrictEqual(this, other) : false;
    }
    /**
     * Get string representation. (wrapper function)
     *
     * This function can get an object of the following form:
     * {
     *    handler: //This can be a callback function of the form
     *             // "function callback(node, options)"or
     *             // a map that maps function names (used in FunctionNodes)
     *             // to callbacks
     *    parenthesis: "keep" //the parenthesis option (This is optional)
     * }
     *
     * @param {Object} [options]
     * @return {string}
     */
    toString(options) {
      var customString = this._getCustomString(options);
      if (typeof customString !== "undefined") {
        return customString;
      }
      return this._toString(options);
    }
    /**
     * Internal function to generate the string output.
     * This has to be implemented by every Node
     *
     * @throws {Error}
     */
    _toString() {
      throw new Error("_toString not implemented for " + this.type);
    }
    /**
     * Get a JSON representation of the node
     * Both .toJSON() and the static .fromJSON(json) should be implemented by all
     * implementations of Node
     * @returns {Object}
     */
    toJSON() {
      throw new Error("Cannot serialize object: toJSON not implemented by " + this.type);
    }
    /**
     * Get HTML representation. (wrapper function)
     *
     * This function can get an object of the following form:
     * {
     *    handler: //This can be a callback function of the form
     *             // "function callback(node, options)" or
     *             // a map that maps function names (used in FunctionNodes)
     *             // to callbacks
     *    parenthesis: "keep" //the parenthesis option (This is optional)
     * }
     *
     * @param {Object} [options]
     * @return {string}
     */
    toHTML(options) {
      var customString = this._getCustomString(options);
      if (typeof customString !== "undefined") {
        return customString;
      }
      return this._toHTML(options);
    }
    /**
     * Internal function to generate the HTML output.
     * This has to be implemented by every Node
     *
     * @throws {Error}
     */
    _toHTML() {
      throw new Error("_toHTML not implemented for " + this.type);
    }
    /**
     * Get LaTeX representation. (wrapper function)
     *
     * This function can get an object of the following form:
     * {
     *    handler: //This can be a callback function of the form
     *             // "function callback(node, options)"or
     *             // a map that maps function names (used in FunctionNodes)
     *             // to callbacks
     *    parenthesis: "keep" //the parenthesis option (This is optional)
     * }
     *
     * @param {Object} [options]
     * @return {string}
     */
    toTex(options) {
      var customString = this._getCustomString(options);
      if (typeof customString !== "undefined") {
        return customString;
      }
      return this._toTex(options);
    }
    /**
     * Internal function to generate the LaTeX output.
     * This has to be implemented by every Node
     *
     * @param {Object} [options]
     * @throws {Error}
     */
    _toTex(options) {
      throw new Error("_toTex not implemented for " + this.type);
    }
    /**
     * Helper used by `to...` functions.
     */
    _getCustomString(options) {
      if (options && typeof options === "object") {
        switch (typeof options.handler) {
          case "object":
          case "undefined":
            return;
          case "function":
            return options.handler(this, options);
          default:
            throw new TypeError("Object or function expected as callback");
        }
      }
    }
    /**
     * Get identifier.
     * @return {string}
     */
    getIdentifier() {
      return this.type;
    }
    /**
     * Get the content of the current Node.
     * @return {Node} node
     **/
    getContent() {
      return this;
    }
  }
  return Node;
}, {
  isClass: true,
  isNode: true
});

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/expression/transform/utils/errorTransform.js
function errorTransform(err) {
  if (err && err.isIndexError) {
    return new IndexError(err.index + 1, err.min + 1, err.max !== void 0 ? err.max + 1 : void 0);
  }
  return err;
}

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/expression/node/utils/access.js
function accessFactory(_ref) {
  var {
    subset
  } = _ref;
  return function access(object2, index) {
    try {
      if (Array.isArray(object2)) {
        return subset(object2, index);
      } else if (object2 && typeof object2.subset === "function") {
        return object2.subset(index);
      } else if (typeof object2 === "string") {
        return subset(object2, index);
      } else if (typeof object2 === "object") {
        if (!index.isObjectProperty()) {
          throw new TypeError("Cannot apply a numeric index as object property");
        }
        return getSafeProperty(object2, index.getObjectProperty());
      } else {
        throw new TypeError("Cannot apply index: unsupported type of object");
      }
    } catch (err) {
      throw errorTransform(err);
    }
  };
}

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/expression/node/AccessorNode.js
var name4 = "AccessorNode";
var dependencies5 = ["subset", "Node"];
var createAccessorNode = /* @__PURE__ */ factory(name4, dependencies5, (_ref) => {
  var {
    subset,
    Node
  } = _ref;
  var access = accessFactory({
    subset
  });
  function needParenthesis(node) {
    return !(isAccessorNode(node) || isArrayNode(node) || isConstantNode(node) || isFunctionNode(node) || isObjectNode(node) || isParenthesisNode(node) || isSymbolNode(node));
  }
  class AccessorNode extends Node {
    /**
     * @constructor AccessorNode
     * @extends {Node}
     * Access an object property or get a matrix subset
     *
     * @param {Node} object                 The object from which to retrieve
     *                                      a property or subset.
     * @param {IndexNode} index             IndexNode containing ranges
     * @param {boolean} [optionalChaining=false]
     *     Optional property, if the accessor was written as optional-chaining
     *     using `a?.b`, or `a?.["b"] with bracket notation.
     *     Forces evaluate to undefined if the given object is undefined or null.
     */
    constructor(object2, index) {
      var optionalChaining = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : false;
      super();
      if (!isNode(object2)) {
        throw new TypeError('Node expected for parameter "object"');
      }
      if (!isIndexNode(index)) {
        throw new TypeError('IndexNode expected for parameter "index"');
      }
      this.object = object2;
      this.index = index;
      this.optionalChaining = optionalChaining;
    }
    // readonly property name
    get name() {
      if (this.index) {
        return this.index.isObjectProperty() ? this.index.getObjectProperty() : "";
      } else {
        return this.object.name || "";
      }
    }
    get type() {
      return name4;
    }
    get isAccessorNode() {
      return true;
    }
    /**
     * Compile a node into a JavaScript function.
     * This basically pre-calculates as much as possible and only leaves open
     * calculations which depend on a dynamic scope with variables.
     * @param {Object} math     Math.js namespace with functions and constants.
     * @param {Object} argNames An object with argument names as key and `true`
     *                          as value. Used in the SymbolNode to optimize
     *                          for arguments from user assigned functions
     *                          (see FunctionAssignmentNode) or special symbols
     *                          like `end` (see IndexNode).
     * @return {function} Returns a function which can be called like:
     *                        evalNode(scope: Object, args: Object, context: *)
     */
    _compile(math2, argNames) {
      var evalObject = this.object._compile(math2, argNames);
      var evalIndex = this.index._compile(math2, argNames);
      var optionalChaining = this.optionalChaining;
      var prevOptionalChaining = isAccessorNode(this.object) && this.object.optionalChaining;
      if (this.index.isObjectProperty()) {
        var prop = this.index.getObjectProperty();
        return function evalAccessorNode(scope, args, context) {
          var ctx = context || {};
          var object2 = evalObject(scope, args, ctx);
          if (optionalChaining && object2 == null) {
            ctx.optionalShortCircuit = true;
            return void 0;
          }
          if (prevOptionalChaining && ctx !== null && ctx !== void 0 && ctx.optionalShortCircuit) {
            return void 0;
          }
          return getSafeProperty(object2, prop);
        };
      } else {
        return function evalAccessorNode(scope, args, context) {
          var ctx = context || {};
          var object2 = evalObject(scope, args, ctx);
          if (optionalChaining && object2 == null) {
            ctx.optionalShortCircuit = true;
            return void 0;
          }
          if (prevOptionalChaining && ctx !== null && ctx !== void 0 && ctx.optionalShortCircuit) {
            return void 0;
          }
          var index = evalIndex(scope, args, object2);
          return access(object2, index);
        };
      }
    }
    /**
     * Execute a callback for each of the child nodes of this node
     * @param {function(child: Node, path: string, parent: Node)} callback
     */
    forEach(callback) {
      callback(this.object, "object", this);
      callback(this.index, "index", this);
    }
    /**
     * Create a new AccessorNode whose children are the results of calling
     * the provided callback function for each child of the original node.
     * @param {function(child: Node, path: string, parent: Node): Node} callback
     * @returns {AccessorNode} Returns a transformed copy of the node
     */
    map(callback) {
      return new AccessorNode(this._ifNode(callback(this.object, "object", this)), this._ifNode(callback(this.index, "index", this)), this.optionalChaining);
    }
    /**
     * Create a clone of this node, a shallow copy
     * @return {AccessorNode}
     */
    clone() {
      return new AccessorNode(this.object, this.index, this.optionalChaining);
    }
    /**
     * Get string representation
     * @param {Object} options
     * @return {string}
     */
    _toString(options) {
      var object2 = this.object.toString(options);
      if (needParenthesis(this.object)) {
        object2 = "(" + object2 + ")";
      }
      var optionalChaining = this.optionalChaining ? this.index.dotNotation ? "?" : "?." : "";
      return object2 + optionalChaining + this.index.toString(options);
    }
    /**
     * Get HTML representation
     * @param {Object} options
     * @return {string}
     */
    _toHTML(options) {
      var object2 = this.object.toHTML(options);
      if (needParenthesis(this.object)) {
        object2 = '<span class="math-parenthesis math-round-parenthesis">(</span>' + object2 + '<span class="math-parenthesis math-round-parenthesis">)</span>';
      }
      return object2 + this.index.toHTML(options);
    }
    /**
     * Get LaTeX representation
     * @param {Object} options
     * @return {string}
     */
    _toTex(options) {
      var object2 = this.object.toTex(options);
      if (needParenthesis(this.object)) {
        object2 = "\\left(' + object + '\\right)";
      }
      return object2 + this.index.toTex(options);
    }
    /**
     * Get a JSON representation of the node
     * @returns {Object}
     */
    toJSON() {
      return {
        mathjs: name4,
        object: this.object,
        index: this.index,
        optionalChaining: this.optionalChaining
      };
    }
    /**
     * Instantiate an AccessorNode from its JSON representation
     * @param {Object} json
     *     An object structured like
     *     `{"mathjs": "AccessorNode", object: ..., index: ...}`,
     *     where mathjs is optional
     * @returns {AccessorNode}
     */
    static fromJSON(json) {
      return new AccessorNode(json.object, json.index, json.optionalChaining);
    }
  }
  _defineProperty(AccessorNode, "name", name4);
  return AccessorNode;
}, {
  isClass: true,
  isNode: true
});

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/expression/node/ArrayNode.js
var name5 = "ArrayNode";
var dependencies6 = ["Node"];
var createArrayNode = /* @__PURE__ */ factory(name5, dependencies6, (_ref) => {
  var {
    Node
  } = _ref;
  class ArrayNode extends Node {
    /**
     * @constructor ArrayNode
     * @extends {Node}
     * Holds an 1-dimensional array with items
     * @param {Node[]} [items]   1 dimensional array with items
     */
    constructor(items) {
      super();
      this.items = items || [];
      if (!Array.isArray(this.items) || !this.items.every(isNode)) {
        throw new TypeError("Array containing Nodes expected");
      }
    }
    get type() {
      return name5;
    }
    get isArrayNode() {
      return true;
    }
    /**
     * Compile a node into a JavaScript function.
     * This basically pre-calculates as much as possible and only leaves open
     * calculations which depend on a dynamic scope with variables.
     * @param {Object} math     Math.js namespace with functions and constants.
     * @param {Object} argNames An object with argument names as key and `true`
     *                          as value. Used in the SymbolNode to optimize
     *                          for arguments from user assigned functions
     *                          (see FunctionAssignmentNode) or special symbols
     *                          like `end` (see IndexNode).
     * @return {function} Returns a function which can be called like:
     *                        evalNode(scope: Object, args: Object, context: *)
     */
    _compile(math2, argNames) {
      var evalItems = map(this.items, function(item) {
        return item._compile(math2, argNames);
      });
      var asMatrix = math2.config.matrix !== "Array";
      if (asMatrix) {
        var matrix = math2.matrix;
        return function evalArrayNode(scope, args, context) {
          return matrix(map(evalItems, function(evalItem) {
            return evalItem(scope, args, context);
          }));
        };
      } else {
        return function evalArrayNode(scope, args, context) {
          return map(evalItems, function(evalItem) {
            return evalItem(scope, args, context);
          });
        };
      }
    }
    /**
     * Execute a callback for each of the child nodes of this node
     * @param {function(child: Node, path: string, parent: Node)} callback
     */
    forEach(callback) {
      for (var i = 0; i < this.items.length; i++) {
        var node = this.items[i];
        callback(node, "items[" + i + "]", this);
      }
    }
    /**
     * Create a new ArrayNode whose children are the results of calling
     * the provided callback function for each child of the original node.
     * @param {function(child: Node, path: string, parent: Node): Node} callback
     * @returns {ArrayNode} Returns a transformed copy of the node
     */
    map(callback) {
      var items = [];
      for (var i = 0; i < this.items.length; i++) {
        items[i] = this._ifNode(callback(this.items[i], "items[" + i + "]", this));
      }
      return new ArrayNode(items);
    }
    /**
     * Create a clone of this node, a shallow copy
     * @return {ArrayNode}
     */
    clone() {
      return new ArrayNode(this.items.slice(0));
    }
    /**
     * Get string representation
     * @param {Object} options
     * @return {string} str
     * @override
     */
    _toString(options) {
      var items = this.items.map(function(node) {
        return node.toString(options);
      });
      return "[" + items.join(", ") + "]";
    }
    /**
     * Get a JSON representation of the node
     * @returns {Object}
     */
    toJSON() {
      return {
        mathjs: name5,
        items: this.items
      };
    }
    /**
     * Instantiate an ArrayNode from its JSON representation
     * @param {Object} json  An object structured like
     *                       `{"mathjs": "ArrayNode", items: [...]}`,
     *                       where mathjs is optional
     * @returns {ArrayNode}
     */
    static fromJSON(json) {
      return new ArrayNode(json.items);
    }
    /**
     * Get HTML representation
     * @param {Object} options
     * @return {string} str
     * @override
     */
    _toHTML(options) {
      var items = this.items.map(function(node) {
        return node.toHTML(options);
      });
      return '<span class="math-parenthesis math-square-parenthesis">[</span>' + items.join('<span class="math-separator">,</span>') + '<span class="math-parenthesis math-square-parenthesis">]</span>';
    }
    /**
     * Get LaTeX representation
     * @param {Object} options
     * @return {string} str
     */
    _toTex(options) {
      function itemsToTex(items, nested) {
        var mixedItems = items.some(isArrayNode) && !items.every(isArrayNode);
        var itemsFormRow = nested || mixedItems;
        var itemSep = itemsFormRow ? "&" : "\\\\";
        var itemsTex = items.map(function(node) {
          if (node.items) {
            return itemsToTex(node.items, !nested);
          } else {
            return node.toTex(options);
          }
        }).join(itemSep);
        return mixedItems || !itemsFormRow || itemsFormRow && !nested ? "\\begin{bmatrix}" + itemsTex + "\\end{bmatrix}" : itemsTex;
      }
      return itemsToTex(this.items, false);
    }
  }
  _defineProperty(ArrayNode, "name", name5);
  return ArrayNode;
}, {
  isClass: true,
  isNode: true
});

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/expression/node/utils/assign.js
function assignFactory(_ref) {
  var {
    subset,
    matrix
  } = _ref;
  return function assign(object2, index, value) {
    try {
      if (Array.isArray(object2)) {
        var result = matrix(object2).subset(index, value).valueOf();
        result.forEach((item, index2) => {
          object2[index2] = item;
        });
        return object2;
      } else if (object2 && typeof object2.subset === "function") {
        return object2.subset(index, value);
      } else if (typeof object2 === "string") {
        return subset(object2, index, value);
      } else if (typeof object2 === "object") {
        if (!index.isObjectProperty()) {
          throw TypeError("Cannot apply a numeric index as object property");
        }
        setSafeProperty(object2, index.getObjectProperty(), value);
        return object2;
      } else {
        throw new TypeError("Cannot apply index: unsupported type of object");
      }
    } catch (err) {
      throw errorTransform(err);
    }
  };
}

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/expression/node/AssignmentNode.js
var name6 = "AssignmentNode";
var dependencies7 = [
  "subset",
  "?matrix",
  // FIXME: should not be needed at all, should be handled by subset
  "Node"
];
var createAssignmentNode = /* @__PURE__ */ factory(name6, dependencies7, (_ref) => {
  var {
    subset,
    matrix,
    Node
  } = _ref;
  var access = accessFactory({
    subset
  });
  var assign = assignFactory({
    subset,
    matrix
  });
  function needParenthesis(node, parenthesis, implicit) {
    if (!parenthesis) {
      parenthesis = "keep";
    }
    var precedence = getPrecedence(node, parenthesis, implicit);
    var exprPrecedence = getPrecedence(node.value, parenthesis, implicit);
    return parenthesis === "all" || exprPrecedence !== null && exprPrecedence <= precedence;
  }
  class AssignmentNode extends Node {
    /**
     * @constructor AssignmentNode
     * @extends {Node}
     *
     * Define a symbol, like `a=3.2`, update a property like `a.b=3.2`, or
     * replace a subset of a matrix like `A[2,2]=42`.
     *
     * Syntax:
     *
     *     new AssignmentNode(symbol, value)
     *     new AssignmentNode(object, index, value)
     *
     * Usage:
     *
     *    new AssignmentNode(new SymbolNode('a'), new ConstantNode(2))  // a=2
     *    new AssignmentNode(new SymbolNode('a'),
     *                       new IndexNode('b'),
     *                       new ConstantNode(2))   // a.b=2
     *    new AssignmentNode(new SymbolNode('a'),
     *                       new IndexNode(1, 2),
     *                       new ConstantNode(3))  // a[1,2]=3
     *
     * @param {SymbolNode | AccessorNode} object
     *     Object on which to assign a value
     * @param {IndexNode} [index=null]
     *     Index, property name or matrix index. Optional. If not provided
     *     and `object` is a SymbolNode, the property is assigned to the
     *     global scope.
     * @param {Node} value
     *     The value to be assigned
     */
    constructor(object2, index, value) {
      super();
      this.object = object2;
      this.index = value ? index : null;
      this.value = value || index;
      if (!isSymbolNode(object2) && !isAccessorNode(object2)) {
        throw new TypeError('SymbolNode or AccessorNode expected as "object"');
      }
      if (isSymbolNode(object2) && object2.name === "end") {
        throw new Error('Cannot assign to symbol "end"');
      }
      if (this.index && !isIndexNode(this.index)) {
        throw new TypeError('IndexNode expected as "index"');
      }
      if (!isNode(this.value)) {
        throw new TypeError('Node expected as "value"');
      }
    }
    // class name for typing purposes:
    // readonly property name
    get name() {
      if (this.index) {
        return this.index.isObjectProperty() ? this.index.getObjectProperty() : "";
      } else {
        return this.object.name || "";
      }
    }
    get type() {
      return name6;
    }
    get isAssignmentNode() {
      return true;
    }
    /**
     * Compile a node into a JavaScript function.
     * This basically pre-calculates as much as possible and only leaves open
     * calculations which depend on a dynamic scope with variables.
     * @param {Object} math     Math.js namespace with functions and constants.
     * @param {Object} argNames An object with argument names as key and `true`
     *                          as value. Used in the SymbolNode to optimize
     *                          for arguments from user assigned functions
     *                          (see FunctionAssignmentNode) or special symbols
     *                          like `end` (see IndexNode).
     * @return {function} Returns a function which can be called like:
     *                        evalNode(scope: Object, args: Object, context: *)
     */
    _compile(math2, argNames) {
      var evalObject = this.object._compile(math2, argNames);
      var evalIndex = this.index ? this.index._compile(math2, argNames) : null;
      var evalValue = this.value._compile(math2, argNames);
      var name25 = this.object.name;
      if (!this.index) {
        if (!isSymbolNode(this.object)) {
          throw new TypeError("SymbolNode expected as object");
        }
        return function evalAssignmentNode(scope, args, context) {
          var value = evalValue(scope, args, context);
          scope.set(name25, value);
          return value;
        };
      } else if (this.index.isObjectProperty()) {
        var prop = this.index.getObjectProperty();
        return function evalAssignmentNode(scope, args, context) {
          var object2 = evalObject(scope, args, context);
          var value = evalValue(scope, args, context);
          setSafeProperty(object2, prop, value);
          return value;
        };
      } else if (isSymbolNode(this.object)) {
        return function evalAssignmentNode(scope, args, context) {
          var childObject = evalObject(scope, args, context);
          var value = evalValue(scope, args, context);
          var index = evalIndex(scope, args, childObject);
          scope.set(name25, assign(childObject, index, value));
          return value;
        };
      } else {
        var evalParentObject = this.object.object._compile(math2, argNames);
        if (this.object.index.isObjectProperty()) {
          var parentProp = this.object.index.getObjectProperty();
          return function evalAssignmentNode(scope, args, context) {
            var parent = evalParentObject(scope, args, context);
            var childObject = getSafeProperty(parent, parentProp);
            var index = evalIndex(scope, args, childObject);
            var value = evalValue(scope, args, context);
            setSafeProperty(parent, parentProp, assign(childObject, index, value));
            return value;
          };
        } else {
          var evalParentIndex = this.object.index._compile(math2, argNames);
          return function evalAssignmentNode(scope, args, context) {
            var parent = evalParentObject(scope, args, context);
            var parentIndex = evalParentIndex(scope, args, parent);
            var childObject = access(parent, parentIndex);
            var index = evalIndex(scope, args, childObject);
            var value = evalValue(scope, args, context);
            assign(parent, parentIndex, assign(childObject, index, value));
            return value;
          };
        }
      }
    }
    /**
     * Execute a callback for each of the child nodes of this node
     * @param {function(child: Node, path: string, parent: Node)} callback
     */
    forEach(callback) {
      callback(this.object, "object", this);
      if (this.index) {
        callback(this.index, "index", this);
      }
      callback(this.value, "value", this);
    }
    /**
     * Create a new AssignmentNode whose children are the results of calling
     * the provided callback function for each child of the original node.
     * @param {function(child: Node, path: string, parent: Node): Node} callback
     * @returns {AssignmentNode} Returns a transformed copy of the node
     */
    map(callback) {
      var object2 = this._ifNode(callback(this.object, "object", this));
      var index = this.index ? this._ifNode(callback(this.index, "index", this)) : null;
      var value = this._ifNode(callback(this.value, "value", this));
      return new AssignmentNode(object2, index, value);
    }
    /**
     * Create a clone of this node, a shallow copy
     * @return {AssignmentNode}
     */
    clone() {
      return new AssignmentNode(this.object, this.index, this.value);
    }
    /**
     * Get string representation
     * @param {Object} options
     * @return {string}
     */
    _toString(options) {
      var object2 = this.object.toString(options);
      var index = this.index ? this.index.toString(options) : "";
      var value = this.value.toString(options);
      if (needParenthesis(this, options && options.parenthesis, options && options.implicit)) {
        value = "(" + value + ")";
      }
      return object2 + index + " = " + value;
    }
    /**
     * Get a JSON representation of the node
     * @returns {Object}
     */
    toJSON() {
      return {
        mathjs: name6,
        object: this.object,
        index: this.index,
        value: this.value
      };
    }
    /**
     * Instantiate an AssignmentNode from its JSON representation
     * @param {Object} json
     *     An object structured like
     *     `{"mathjs": "AssignmentNode", object: ..., index: ..., value: ...}`,
     *     where mathjs is optional
     * @returns {AssignmentNode}
     */
    static fromJSON(json) {
      return new AssignmentNode(json.object, json.index, json.value);
    }
    /**
     * Get HTML representation
     * @param {Object} options
     * @return {string}
     */
    _toHTML(options) {
      var object2 = this.object.toHTML(options);
      var index = this.index ? this.index.toHTML(options) : "";
      var value = this.value.toHTML(options);
      if (needParenthesis(this, options && options.parenthesis, options && options.implicit)) {
        value = '<span class="math-paranthesis math-round-parenthesis">(</span>' + value + '<span class="math-paranthesis math-round-parenthesis">)</span>';
      }
      return object2 + index + '<span class="math-operator math-assignment-operator math-variable-assignment-operator math-binary-operator">=</span>' + value;
    }
    /**
     * Get LaTeX representation
     * @param {Object} options
     * @return {string}
     */
    _toTex(options) {
      var object2 = this.object.toTex(options);
      var index = this.index ? this.index.toTex(options) : "";
      var value = this.value.toTex(options);
      if (needParenthesis(this, options && options.parenthesis, options && options.implicit)) {
        value = "\\left(".concat(value, "\\right)");
      }
      return object2 + index + "=" + value;
    }
  }
  _defineProperty(AssignmentNode, "name", name6);
  return AssignmentNode;
}, {
  isClass: true,
  isNode: true
});

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/expression/node/BlockNode.js
var name7 = "BlockNode";
var dependencies8 = ["ResultSet", "Node"];
var createBlockNode = /* @__PURE__ */ factory(name7, dependencies8, (_ref) => {
  var {
    ResultSet,
    Node
  } = _ref;
  class BlockNode extends Node {
    /**
     * @constructor BlockNode
     * @extends {Node}
     * Holds a set with blocks
     * @param {Array.<{node: Node} | {node: Node, visible: boolean}>} blocks
     *            An array with blocks, where a block is constructed as an
     *            Object with properties block, which is a Node, and visible,
     *            which is a boolean. The property visible is optional and
     *            is true by default
     */
    constructor(blocks) {
      super();
      if (!Array.isArray(blocks)) throw new Error("Array expected");
      this.blocks = blocks.map(function(block) {
        var node = block && block.node;
        var visible = block && block.visible !== void 0 ? block.visible : true;
        if (!isNode(node)) throw new TypeError('Property "node" must be a Node');
        if (typeof visible !== "boolean") {
          throw new TypeError('Property "visible" must be a boolean');
        }
        return {
          node,
          visible
        };
      });
    }
    get type() {
      return name7;
    }
    get isBlockNode() {
      return true;
    }
    /**
     * Compile a node into a JavaScript function.
     * This basically pre-calculates as much as possible and only leaves open
     * calculations which depend on a dynamic scope with variables.
     * @param {Object} math     Math.js namespace with functions and constants.
     * @param {Object} argNames An object with argument names as key and `true`
     *                          as value. Used in the SymbolNode to optimize
     *                          for arguments from user assigned functions
     *                          (see FunctionAssignmentNode) or special symbols
     *                          like `end` (see IndexNode).
     * @return {function} Returns a function which can be called like:
     *                        evalNode(scope: Object, args: Object, context: *)
     */
    _compile(math2, argNames) {
      var evalBlocks = map(this.blocks, function(block) {
        return {
          evaluate: block.node._compile(math2, argNames),
          visible: block.visible
        };
      });
      return function evalBlockNodes(scope, args, context) {
        var results = [];
        forEach(evalBlocks, function evalBlockNode(block) {
          var result = block.evaluate(scope, args, context);
          if (block.visible) {
            results.push(result);
          }
        });
        return new ResultSet(results);
      };
    }
    /**
     * Execute a callback for each of the child blocks of this node
     * @param {function(child: Node, path: string, parent: Node)} callback
     */
    forEach(callback) {
      for (var i = 0; i < this.blocks.length; i++) {
        callback(this.blocks[i].node, "blocks[" + i + "].node", this);
      }
    }
    /**
     * Create a new BlockNode whose children are the results of calling
     * the provided callback function for each child of the original node.
     * @param {function(child: Node, path: string, parent: Node): Node} callback
     * @returns {BlockNode} Returns a transformed copy of the node
     */
    map(callback) {
      var blocks = [];
      for (var i = 0; i < this.blocks.length; i++) {
        var block = this.blocks[i];
        var node = this._ifNode(callback(block.node, "blocks[" + i + "].node", this));
        blocks[i] = {
          node,
          visible: block.visible
        };
      }
      return new BlockNode(blocks);
    }
    /**
     * Create a clone of this node, a shallow copy
     * @return {BlockNode}
     */
    clone() {
      var blocks = this.blocks.map(function(block) {
        return {
          node: block.node,
          visible: block.visible
        };
      });
      return new BlockNode(blocks);
    }
    /**
     * Get string representation
     * @param {Object} options
     * @return {string} str
     * @override
     */
    _toString(options) {
      return this.blocks.map(function(param) {
        return param.node.toString(options) + (param.visible ? "" : ";");
      }).join("\n");
    }
    /**
     * Get a JSON representation of the node
     * @returns {Object}
     */
    toJSON() {
      return {
        mathjs: name7,
        blocks: this.blocks
      };
    }
    /**
     * Instantiate an BlockNode from its JSON representation
     * @param {Object} json
     *     An object structured like
     *     `{"mathjs": "BlockNode", blocks: [{node: ..., visible: false}, ...]}`,
     *     where mathjs is optional
     * @returns {BlockNode}
     */
    static fromJSON(json) {
      return new BlockNode(json.blocks);
    }
    /**
     * Get HTML representation
     * @param {Object} options
     * @return {string} str
     * @override
     */
    _toHTML(options) {
      return this.blocks.map(function(param) {
        return param.node.toHTML(options) + (param.visible ? "" : '<span class="math-separator">;</span>');
      }).join('<span class="math-separator"><br /></span>');
    }
    /**
     * Get LaTeX representation
     * @param {Object} options
     * @return {string} str
     */
    _toTex(options) {
      return this.blocks.map(function(param) {
        return param.node.toTex(options) + (param.visible ? "" : ";");
      }).join("\\;\\;\n");
    }
  }
  _defineProperty(BlockNode, "name", name7);
  return BlockNode;
}, {
  isClass: true,
  isNode: true
});

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/expression/node/ConditionalNode.js
var name8 = "ConditionalNode";
var dependencies9 = ["Node"];
var createConditionalNode = /* @__PURE__ */ factory(name8, dependencies9, (_ref) => {
  var {
    Node
  } = _ref;
  function testCondition(condition) {
    if (typeof condition === "number" || typeof condition === "boolean" || typeof condition === "string") {
      return !!condition;
    }
    if (condition) {
      if (isBigNumber(condition)) {
        return !condition.isZero();
      }
      if (isComplex(condition)) {
        return !!(condition.re || condition.im);
      }
      if (isUnit(condition)) {
        return !!condition.value;
      }
    }
    if (condition === null || condition === void 0) {
      return false;
    }
    throw new TypeError('Unsupported type of condition "' + typeOf(condition) + '"');
  }
  class ConditionalNode extends Node {
    /**
     * A lazy evaluating conditional operator: 'condition ? trueExpr : falseExpr'
     *
     * @param {Node} condition   Condition, must result in a boolean
     * @param {Node} trueExpr    Expression evaluated when condition is true
     * @param {Node} falseExpr   Expression evaluated when condition is true
     *
     * @constructor ConditionalNode
     * @extends {Node}
     */
    constructor(condition, trueExpr, falseExpr) {
      super();
      if (!isNode(condition)) {
        throw new TypeError("Parameter condition must be a Node");
      }
      if (!isNode(trueExpr)) {
        throw new TypeError("Parameter trueExpr must be a Node");
      }
      if (!isNode(falseExpr)) {
        throw new TypeError("Parameter falseExpr must be a Node");
      }
      this.condition = condition;
      this.trueExpr = trueExpr;
      this.falseExpr = falseExpr;
    }
    get type() {
      return name8;
    }
    get isConditionalNode() {
      return true;
    }
    /**
     * Compile a node into a JavaScript function.
     * This basically pre-calculates as much as possible and only leaves open
     * calculations which depend on a dynamic scope with variables.
     * @param {Object} math     Math.js namespace with functions and constants.
     * @param {Object} argNames An object with argument names as key and `true`
     *                          as value. Used in the SymbolNode to optimize
     *                          for arguments from user assigned functions
     *                          (see FunctionAssignmentNode) or special symbols
     *                          like `end` (see IndexNode).
     * @return {function} Returns a function which can be called like:
     *                        evalNode(scope: Object, args: Object, context: *)
     */
    _compile(math2, argNames) {
      var evalCondition = this.condition._compile(math2, argNames);
      var evalTrueExpr = this.trueExpr._compile(math2, argNames);
      var evalFalseExpr = this.falseExpr._compile(math2, argNames);
      return function evalConditionalNode(scope, args, context) {
        return testCondition(evalCondition(scope, args, context)) ? evalTrueExpr(scope, args, context) : evalFalseExpr(scope, args, context);
      };
    }
    /**
     * Execute a callback for each of the child nodes of this node
     * @param {function(child: Node, path: string, parent: Node)} callback
     */
    forEach(callback) {
      callback(this.condition, "condition", this);
      callback(this.trueExpr, "trueExpr", this);
      callback(this.falseExpr, "falseExpr", this);
    }
    /**
     * Create a new ConditionalNode whose children are the results of calling
     * the provided callback function for each child of the original node.
     * @param {function(child: Node, path: string, parent: Node): Node} callback
     * @returns {ConditionalNode} Returns a transformed copy of the node
     */
    map(callback) {
      return new ConditionalNode(this._ifNode(callback(this.condition, "condition", this)), this._ifNode(callback(this.trueExpr, "trueExpr", this)), this._ifNode(callback(this.falseExpr, "falseExpr", this)));
    }
    /**
     * Create a clone of this node, a shallow copy
     * @return {ConditionalNode}
     */
    clone() {
      return new ConditionalNode(this.condition, this.trueExpr, this.falseExpr);
    }
    /**
     * Get string representation
     * @param {Object} options
     * @return {string} str
     */
    _toString(options) {
      var parenthesis = options && options.parenthesis ? options.parenthesis : "keep";
      var precedence = getPrecedence(this, parenthesis, options && options.implicit);
      var condition = this.condition.toString(options);
      var conditionPrecedence = getPrecedence(this.condition, parenthesis, options && options.implicit);
      if (parenthesis === "all" || this.condition.type === "OperatorNode" || conditionPrecedence !== null && conditionPrecedence <= precedence) {
        condition = "(" + condition + ")";
      }
      var trueExpr = this.trueExpr.toString(options);
      var truePrecedence = getPrecedence(this.trueExpr, parenthesis, options && options.implicit);
      if (parenthesis === "all" || this.trueExpr.type === "OperatorNode" || truePrecedence !== null && truePrecedence <= precedence) {
        trueExpr = "(" + trueExpr + ")";
      }
      var falseExpr = this.falseExpr.toString(options);
      var falsePrecedence = getPrecedence(this.falseExpr, parenthesis, options && options.implicit);
      if (parenthesis === "all" || this.falseExpr.type === "OperatorNode" || falsePrecedence !== null && falsePrecedence <= precedence) {
        falseExpr = "(" + falseExpr + ")";
      }
      return condition + " ? " + trueExpr + " : " + falseExpr;
    }
    /**
     * Get a JSON representation of the node
     * @returns {Object}
     */
    toJSON() {
      return {
        mathjs: name8,
        condition: this.condition,
        trueExpr: this.trueExpr,
        falseExpr: this.falseExpr
      };
    }
    /**
     * Instantiate an ConditionalNode from its JSON representation
     * @param {Object} json
     *     An object structured like
     *     ```
     *     {"mathjs": "ConditionalNode",
     *      "condition": ...,
     *      "trueExpr": ...,
     *      "falseExpr": ...}
     *     ```
     *     where mathjs is optional
     * @returns {ConditionalNode}
     */
    static fromJSON(json) {
      return new ConditionalNode(json.condition, json.trueExpr, json.falseExpr);
    }
    /**
     * Get HTML representation
     * @param {Object} options
     * @return {string} str
     */
    _toHTML(options) {
      var parenthesis = options && options.parenthesis ? options.parenthesis : "keep";
      var precedence = getPrecedence(this, parenthesis, options && options.implicit);
      var condition = this.condition.toHTML(options);
      var conditionPrecedence = getPrecedence(this.condition, parenthesis, options && options.implicit);
      if (parenthesis === "all" || this.condition.type === "OperatorNode" || conditionPrecedence !== null && conditionPrecedence <= precedence) {
        condition = '<span class="math-parenthesis math-round-parenthesis">(</span>' + condition + '<span class="math-parenthesis math-round-parenthesis">)</span>';
      }
      var trueExpr = this.trueExpr.toHTML(options);
      var truePrecedence = getPrecedence(this.trueExpr, parenthesis, options && options.implicit);
      if (parenthesis === "all" || this.trueExpr.type === "OperatorNode" || truePrecedence !== null && truePrecedence <= precedence) {
        trueExpr = '<span class="math-parenthesis math-round-parenthesis">(</span>' + trueExpr + '<span class="math-parenthesis math-round-parenthesis">)</span>';
      }
      var falseExpr = this.falseExpr.toHTML(options);
      var falsePrecedence = getPrecedence(this.falseExpr, parenthesis, options && options.implicit);
      if (parenthesis === "all" || this.falseExpr.type === "OperatorNode" || falsePrecedence !== null && falsePrecedence <= precedence) {
        falseExpr = '<span class="math-parenthesis math-round-parenthesis">(</span>' + falseExpr + '<span class="math-parenthesis math-round-parenthesis">)</span>';
      }
      return condition + '<span class="math-operator math-conditional-operator">?</span>' + trueExpr + '<span class="math-operator math-conditional-operator">:</span>' + falseExpr;
    }
    /**
     * Get LaTeX representation
     * @param {Object} options
     * @return {string} str
     */
    _toTex(options) {
      return "\\begin{cases} {" + this.trueExpr.toTex(options) + "}, &\\quad{\\text{if }\\;" + this.condition.toTex(options) + "}\\\\{" + this.falseExpr.toTex(options) + "}, &\\quad{\\text{otherwise}}\\end{cases}";
    }
  }
  _defineProperty(ConditionalNode, "name", name8);
  return ConditionalNode;
}, {
  isClass: true,
  isNode: true
});

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/utils/latex.js
var import_escape_latex = __toESM(require_dist(), 1);
var latexSymbols = {
  // GREEK LETTERS
  Alpha: "A",
  alpha: "\\alpha",
  Beta: "B",
  beta: "\\beta",
  Gamma: "\\Gamma",
  gamma: "\\gamma",
  Delta: "\\Delta",
  delta: "\\delta",
  Epsilon: "E",
  epsilon: "\\epsilon",
  varepsilon: "\\varepsilon",
  Zeta: "Z",
  zeta: "\\zeta",
  Eta: "H",
  eta: "\\eta",
  Theta: "\\Theta",
  theta: "\\theta",
  vartheta: "\\vartheta",
  Iota: "I",
  iota: "\\iota",
  Kappa: "K",
  kappa: "\\kappa",
  varkappa: "\\varkappa",
  Lambda: "\\Lambda",
  lambda: "\\lambda",
  Mu: "M",
  mu: "\\mu",
  Nu: "N",
  nu: "\\nu",
  Xi: "\\Xi",
  xi: "\\xi",
  Omicron: "O",
  omicron: "o",
  Pi: "\\Pi",
  pi: "\\pi",
  varpi: "\\varpi",
  Rho: "P",
  rho: "\\rho",
  varrho: "\\varrho",
  Sigma: "\\Sigma",
  sigma: "\\sigma",
  varsigma: "\\varsigma",
  Tau: "T",
  tau: "\\tau",
  Upsilon: "\\Upsilon",
  upsilon: "\\upsilon",
  Phi: "\\Phi",
  phi: "\\phi",
  varphi: "\\varphi",
  Chi: "X",
  chi: "\\chi",
  Psi: "\\Psi",
  psi: "\\psi",
  Omega: "\\Omega",
  omega: "\\omega",
  // logic
  true: "\\mathrm{True}",
  false: "\\mathrm{False}",
  // other
  i: "i",
  // TODO use \i ??
  inf: "\\infty",
  Inf: "\\infty",
  infinity: "\\infty",
  Infinity: "\\infty",
  oo: "\\infty",
  lim: "\\lim",
  undefined: "\\mathbf{?}"
};
var latexOperators = {
  transpose: "^\\top",
  ctranspose: "^H",
  factorial: "!",
  pow: "^",
  dotPow: ".^\\wedge",
  // TODO find ideal solution
  unaryPlus: "+",
  unaryMinus: "-",
  bitNot: "\\~",
  // TODO find ideal solution
  not: "\\neg",
  multiply: "\\cdot",
  divide: "\\frac",
  // TODO how to handle that properly?
  dotMultiply: ".\\cdot",
  // TODO find ideal solution
  dotDivide: ".:",
  // TODO find ideal solution
  mod: "\\mod",
  add: "+",
  subtract: "-",
  to: "\\rightarrow",
  leftShift: "<<",
  rightArithShift: ">>",
  rightLogShift: ">>>",
  equal: "=",
  unequal: "\\neq",
  smaller: "<",
  larger: ">",
  smallerEq: "\\leq",
  largerEq: "\\geq",
  bitAnd: "\\&",
  bitXor: "\\underline{|}",
  bitOr: "|",
  and: "\\wedge",
  xor: "\\veebar",
  or: "\\vee"
};
var latexFunctions = {
  // arithmetic
  abs: {
    1: "\\left|${args[0]}\\right|"
  },
  add: {
    2: "\\left(${args[0]}".concat(latexOperators.add, "${args[1]}\\right)")
  },
  cbrt: {
    1: "\\sqrt[3]{${args[0]}}"
  },
  ceil: {
    1: "\\left\\lceil${args[0]}\\right\\rceil"
  },
  cube: {
    1: "\\left(${args[0]}\\right)^3"
  },
  divide: {
    2: "\\frac{${args[0]}}{${args[1]}}"
  },
  dotDivide: {
    2: "\\left(${args[0]}".concat(latexOperators.dotDivide, "${args[1]}\\right)")
  },
  dotMultiply: {
    2: "\\left(${args[0]}".concat(latexOperators.dotMultiply, "${args[1]}\\right)")
  },
  dotPow: {
    2: "\\left(${args[0]}".concat(latexOperators.dotPow, "${args[1]}\\right)")
  },
  exp: {
    1: "\\exp\\left(${args[0]}\\right)"
  },
  expm1: "\\left(e".concat(latexOperators.pow, "{${args[0]}}-1\\right)"),
  fix: {
    1: "\\mathrm{${name}}\\left(${args[0]}\\right)"
  },
  floor: {
    1: "\\left\\lfloor${args[0]}\\right\\rfloor"
  },
  fraction: {
    2: "\\frac{${args[0]}}{${args[1]}}"
  },
  gcd: "\\gcd\\left(${args}\\right)",
  hypot: "\\hypot\\left(${args}\\right)",
  log: {
    1: "\\ln\\left(${args[0]}\\right)",
    2: "\\log_{${args[1]}}\\left(${args[0]}\\right)"
  },
  log10: {
    1: "\\log_{10}\\left(${args[0]}\\right)"
  },
  log1p: {
    1: "\\ln\\left(${args[0]}+1\\right)",
    2: "\\log_{${args[1]}}\\left(${args[0]}+1\\right)"
  },
  log2: "\\log_{2}\\left(${args[0]}\\right)",
  mod: {
    2: "\\left(${args[0]}".concat(latexOperators.mod, "${args[1]}\\right)")
  },
  multiply: {
    2: "\\left(${args[0]}".concat(latexOperators.multiply, "${args[1]}\\right)")
  },
  norm: {
    1: "\\left\\|${args[0]}\\right\\|",
    2: void 0
    // use default template
  },
  nthRoot: {
    2: "\\sqrt[${args[1]}]{${args[0]}}"
  },
  nthRoots: {
    2: "\\{y : y^${args[1]} = {${args[0]}}\\}"
  },
  pow: {
    2: "\\left(${args[0]}\\right)".concat(latexOperators.pow, "{${args[1]}}")
  },
  round: {
    1: "\\left\\lfloor${args[0]}\\right\\rceil",
    2: void 0
    // use default template
  },
  sign: {
    1: "\\mathrm{${name}}\\left(${args[0]}\\right)"
  },
  sqrt: {
    1: "\\sqrt{${args[0]}}"
  },
  square: {
    1: "\\left(${args[0]}\\right)^2"
  },
  subtract: {
    2: "\\left(${args[0]}".concat(latexOperators.subtract, "${args[1]}\\right)")
  },
  unaryMinus: {
    1: "".concat(latexOperators.unaryMinus, "\\left(${args[0]}\\right)")
  },
  unaryPlus: {
    1: "".concat(latexOperators.unaryPlus, "\\left(${args[0]}\\right)")
  },
  // bitwise
  bitAnd: {
    2: "\\left(${args[0]}".concat(latexOperators.bitAnd, "${args[1]}\\right)")
  },
  bitNot: {
    1: latexOperators.bitNot + "\\left(${args[0]}\\right)"
  },
  bitOr: {
    2: "\\left(${args[0]}".concat(latexOperators.bitOr, "${args[1]}\\right)")
  },
  bitXor: {
    2: "\\left(${args[0]}".concat(latexOperators.bitXor, "${args[1]}\\right)")
  },
  leftShift: {
    2: "\\left(${args[0]}".concat(latexOperators.leftShift, "${args[1]}\\right)")
  },
  rightArithShift: {
    2: "\\left(${args[0]}".concat(latexOperators.rightArithShift, "${args[1]}\\right)")
  },
  rightLogShift: {
    2: "\\left(${args[0]}".concat(latexOperators.rightLogShift, "${args[1]}\\right)")
  },
  // combinatorics
  bellNumbers: {
    1: "\\mathrm{B}_{${args[0]}}"
  },
  catalan: {
    1: "\\mathrm{C}_{${args[0]}}"
  },
  stirlingS2: {
    2: "\\mathrm{S}\\left(${args}\\right)"
  },
  // complex
  arg: {
    1: "\\arg\\left(${args[0]}\\right)"
  },
  conj: {
    1: "\\left(${args[0]}\\right)^*"
  },
  im: {
    1: "\\Im\\left\\lbrace${args[0]}\\right\\rbrace"
  },
  re: {
    1: "\\Re\\left\\lbrace${args[0]}\\right\\rbrace"
  },
  // logical
  and: {
    2: "\\left(${args[0]}".concat(latexOperators.and, "${args[1]}\\right)")
  },
  not: {
    1: latexOperators.not + "\\left(${args[0]}\\right)"
  },
  or: {
    2: "\\left(${args[0]}".concat(latexOperators.or, "${args[1]}\\right)")
  },
  xor: {
    2: "\\left(${args[0]}".concat(latexOperators.xor, "${args[1]}\\right)")
  },
  // matrix
  cross: {
    2: "\\left(${args[0]}\\right)\\times\\left(${args[1]}\\right)"
  },
  ctranspose: {
    1: "\\left(${args[0]}\\right)".concat(latexOperators.ctranspose)
  },
  det: {
    1: "\\det\\left(${args[0]}\\right)"
  },
  dot: {
    2: "\\left(${args[0]}\\cdot${args[1]}\\right)"
  },
  expm: {
    1: "\\exp\\left(${args[0]}\\right)"
  },
  inv: {
    1: "\\left(${args[0]}\\right)^{-1}"
  },
  pinv: {
    1: "\\left(${args[0]}\\right)^{+}"
  },
  sqrtm: {
    1: "{${args[0]}}".concat(latexOperators.pow, "{\\frac{1}{2}}")
  },
  trace: {
    1: "\\mathrm{tr}\\left(${args[0]}\\right)"
  },
  transpose: {
    1: "\\left(${args[0]}\\right)".concat(latexOperators.transpose)
  },
  // probability
  combinations: {
    2: "\\binom{${args[0]}}{${args[1]}}"
  },
  combinationsWithRep: {
    2: "\\left(\\!\\!{\\binom{${args[0]}}{${args[1]}}}\\!\\!\\right)"
  },
  factorial: {
    1: "\\left(${args[0]}\\right)".concat(latexOperators.factorial)
  },
  gamma: {
    1: "\\Gamma\\left(${args[0]}\\right)"
  },
  lgamma: {
    1: "\\ln\\Gamma\\left(${args[0]}\\right)"
  },
  // relational
  equal: {
    2: "\\left(${args[0]}".concat(latexOperators.equal, "${args[1]}\\right)")
  },
  larger: {
    2: "\\left(${args[0]}".concat(latexOperators.larger, "${args[1]}\\right)")
  },
  largerEq: {
    2: "\\left(${args[0]}".concat(latexOperators.largerEq, "${args[1]}\\right)")
  },
  smaller: {
    2: "\\left(${args[0]}".concat(latexOperators.smaller, "${args[1]}\\right)")
  },
  smallerEq: {
    2: "\\left(${args[0]}".concat(latexOperators.smallerEq, "${args[1]}\\right)")
  },
  unequal: {
    2: "\\left(${args[0]}".concat(latexOperators.unequal, "${args[1]}\\right)")
  },
  // special
  erf: {
    1: "erf\\left(${args[0]}\\right)"
  },
  // statistics
  max: "\\max\\left(${args}\\right)",
  min: "\\min\\left(${args}\\right)",
  variance: "\\mathrm{Var}\\left(${args}\\right)",
  // trigonometry
  acos: {
    1: "\\cos^{-1}\\left(${args[0]}\\right)"
  },
  acosh: {
    1: "\\cosh^{-1}\\left(${args[0]}\\right)"
  },
  acot: {
    1: "\\cot^{-1}\\left(${args[0]}\\right)"
  },
  acoth: {
    1: "\\coth^{-1}\\left(${args[0]}\\right)"
  },
  acsc: {
    1: "\\csc^{-1}\\left(${args[0]}\\right)"
  },
  acsch: {
    1: "\\mathrm{csch}^{-1}\\left(${args[0]}\\right)"
  },
  asec: {
    1: "\\sec^{-1}\\left(${args[0]}\\right)"
  },
  asech: {
    1: "\\mathrm{sech}^{-1}\\left(${args[0]}\\right)"
  },
  asin: {
    1: "\\sin^{-1}\\left(${args[0]}\\right)"
  },
  asinh: {
    1: "\\sinh^{-1}\\left(${args[0]}\\right)"
  },
  atan: {
    1: "\\tan^{-1}\\left(${args[0]}\\right)"
  },
  atan2: {
    2: "\\mathrm{atan2}\\left(${args}\\right)"
  },
  atanh: {
    1: "\\tanh^{-1}\\left(${args[0]}\\right)"
  },
  cos: {
    1: "\\cos\\left(${args[0]}\\right)"
  },
  cosh: {
    1: "\\cosh\\left(${args[0]}\\right)"
  },
  cot: {
    1: "\\cot\\left(${args[0]}\\right)"
  },
  coth: {
    1: "\\coth\\left(${args[0]}\\right)"
  },
  csc: {
    1: "\\csc\\left(${args[0]}\\right)"
  },
  csch: {
    1: "\\mathrm{csch}\\left(${args[0]}\\right)"
  },
  sec: {
    1: "\\sec\\left(${args[0]}\\right)"
  },
  sech: {
    1: "\\mathrm{sech}\\left(${args[0]}\\right)"
  },
  sin: {
    1: "\\sin\\left(${args[0]}\\right)"
  },
  sinh: {
    1: "\\sinh\\left(${args[0]}\\right)"
  },
  tan: {
    1: "\\tan\\left(${args[0]}\\right)"
  },
  tanh: {
    1: "\\tanh\\left(${args[0]}\\right)"
  },
  // unit
  to: {
    2: "\\left(${args[0]}".concat(latexOperators.to, "${args[1]}\\right)")
  },
  // utils
  numeric: function numeric(node, options) {
    return node.args[0].toTex();
  },
  // type
  number: {
    0: "0",
    1: "\\left(${args[0]}\\right)",
    2: "\\left(\\left(${args[0]}\\right)${args[1]}\\right)"
  },
  string: {
    0: '\\mathtt{""}',
    1: "\\mathrm{string}\\left(${args[0]}\\right)"
  },
  bignumber: {
    0: "0",
    1: "\\left(${args[0]}\\right)"
  },
  bigint: {
    0: "0",
    1: "\\left(${args[0]}\\right)"
  },
  complex: {
    0: "0",
    1: "\\left(${args[0]}\\right)",
    2: "\\left(\\left(${args[0]}\\right)+".concat(latexSymbols.i, "\\cdot\\left(${args[1]}\\right)\\right)")
  },
  matrix: {
    0: "\\begin{bmatrix}\\end{bmatrix}",
    1: "\\left(${args[0]}\\right)",
    2: "\\left(${args[0]}\\right)"
  },
  sparse: {
    0: "\\begin{bsparse}\\end{bsparse}",
    1: "\\left(${args[0]}\\right)"
  },
  unit: {
    1: "\\left(${args[0]}\\right)",
    2: "\\left(\\left(${args[0]}\\right)${args[1]}\\right)"
  }
};
var defaultTemplate = "\\mathrm{${name}}\\left(${args}\\right)";
var latexUnits = {
  deg: "^\\circ"
};
function escapeLatex(string3) {
  return (0, import_escape_latex.default)(string3, {
    preserveFormatting: true
  });
}
function toSymbol(name25, isUnit2) {
  isUnit2 = typeof isUnit2 === "undefined" ? false : isUnit2;
  if (isUnit2) {
    if (hasOwnProperty(latexUnits, name25)) {
      return latexUnits[name25];
    }
    return "\\mathrm{" + escapeLatex(name25) + "}";
  }
  if (hasOwnProperty(latexSymbols, name25)) {
    return latexSymbols[name25];
  }
  return escapeLatex(name25);
}

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/expression/node/ConstantNode.js
var name9 = "ConstantNode";
var dependencies10 = ["Node", "isBounded"];
var createConstantNode = /* @__PURE__ */ factory(name9, dependencies10, (_ref) => {
  var {
    Node,
    isBounded
  } = _ref;
  class ConstantNode extends Node {
    /**
     * A ConstantNode holds a constant value like a number or string.
     *
     * Usage:
     *
     *     new ConstantNode(2.3)
     *     new ConstantNode('hello')
     *
     * @param {*} value    Value can be any type (number, BigNumber, bigint, string, ...)
     * @constructor ConstantNode
     * @extends {Node}
     */
    constructor(value) {
      super();
      this.value = value;
    }
    get type() {
      return name9;
    }
    get isConstantNode() {
      return true;
    }
    /**
     * Compile a node into a JavaScript function.
     * This basically pre-calculates as much as possible and only leaves open
     * calculations which depend on a dynamic scope with variables.
     * @param {Object} math     Math.js namespace with functions and constants.
     * @param {Object} argNames An object with argument names as key and `true`
     *                          as value. Used in the SymbolNode to optimize
     *                          for arguments from user assigned functions
     *                          (see FunctionAssignmentNode) or special symbols
     *                          like `end` (see IndexNode).
     * @return {function} Returns a function which can be called like:
     *                        evalNode(scope: Object, args: Object, context: *)
     */
    _compile(math2, argNames) {
      var value = this.value;
      return function evalConstantNode() {
        return value;
      };
    }
    /**
     * Execute a callback for each of the child nodes of this node
     * @param {function(child: Node, path: string, parent: Node)} callback
     */
    forEach(callback) {
    }
    /**
     * Create a new ConstantNode with children produced by the given callback.
     * Trivial because there are no children.
     * @param {function(child: Node, path: string, parent: Node) : Node} callback
     * @returns {ConstantNode} Returns a clone of the node
     */
    map(callback) {
      return this.clone();
    }
    /**
     * Create a clone of this node, a shallow copy
     * @return {ConstantNode}
     */
    clone() {
      return new ConstantNode(this.value);
    }
    /**
     * Get string representation
     * @param {Object} options
     * @return {string} str
     */
    _toString(options) {
      return format3(this.value, options);
    }
    /**
     * Get HTML representation
     * @param {Object} options
     * @return {string} str
     */
    _toHTML(options) {
      var value = this._toString(options);
      switch (typeOf(this.value)) {
        case "number":
        case "bigint":
        case "BigNumber":
        case "Fraction":
          return '<span class="math-number">' + value + "</span>";
        case "string":
          return '<span class="math-string">' + value + "</span>";
        case "boolean":
          return '<span class="math-boolean">' + value + "</span>";
        case "null":
          return '<span class="math-null-symbol">' + value + "</span>";
        case "undefined":
          return '<span class="math-undefined">' + value + "</span>";
        default:
          return '<span class="math-symbol">' + value + "</span>";
      }
    }
    /**
     * Get a JSON representation of the node
     * @returns {Object}
     */
    toJSON() {
      return {
        mathjs: name9,
        value: this.value
      };
    }
    /**
     * Instantiate a ConstantNode from its JSON representation
     * @param {Object} json  An object structured like
     *                       `{"mathjs": "SymbolNode", value: 2.3}`,
     *                       where mathjs is optional
     * @returns {ConstantNode}
     */
    static fromJSON(json) {
      return new ConstantNode(json.value);
    }
    /**
     * Get LaTeX representation
     * @param {Object} options
     * @return {string} str
     */
    _toTex(options) {
      var value = this._toString(options);
      var type = typeOf(this.value);
      switch (type) {
        case "string":
          return "\\mathtt{" + escapeLatex(value) + "}";
        case "number":
        case "BigNumber": {
          if (!isBounded(this.value)) {
            return this.value.valueOf() < 0 ? "-\\infty" : "\\infty";
          }
          var index = value.toLowerCase().indexOf("e");
          if (index !== -1) {
            return value.substring(0, index) + "\\cdot10^{" + value.substring(index + 1) + "}";
          }
          return value;
        }
        case "bigint": {
          return value.toString();
        }
        case "Fraction":
          return this.value.toLatex();
        default:
          return value;
      }
    }
  }
  _defineProperty(ConstantNode, "name", name9);
  return ConstantNode;
}, {
  isClass: true,
  isNode: true
});

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/expression/node/FunctionAssignmentNode.js
var name10 = "FunctionAssignmentNode";
var dependencies11 = ["typed", "Node"];
var createFunctionAssignmentNode = /* @__PURE__ */ factory(name10, dependencies11, (_ref) => {
  var {
    typed,
    Node
  } = _ref;
  function needParenthesis(node, parenthesis, implicit) {
    var precedence = getPrecedence(node, parenthesis, implicit);
    var exprPrecedence = getPrecedence(node.expr, parenthesis, implicit);
    return parenthesis === "all" || exprPrecedence !== null && exprPrecedence <= precedence;
  }
  class FunctionAssignmentNode extends Node {
    /**
     * @constructor FunctionAssignmentNode
     * @extends {Node}
     * Function assignment
     *
     * @param {string} name           Function name
     * @param {string[] | Array.<{name: string, type: string}>} params
     *                                Array with function parameter names, or an
     *                                array with objects containing the name
     *                                and type of the parameter
     * @param {Node} expr             The function expression
     */
    constructor(name25, params, expr) {
      super();
      if (typeof name25 !== "string") {
        throw new TypeError('String expected for parameter "name"');
      }
      if (!Array.isArray(params)) {
        throw new TypeError('Array containing strings or objects expected for parameter "params"');
      }
      if (!isNode(expr)) {
        throw new TypeError('Node expected for parameter "expr"');
      }
      if (keywords.has(name25)) {
        throw new Error('Illegal function name, "' + name25 + '" is a reserved keyword');
      }
      var paramNames = /* @__PURE__ */ new Set();
      for (var param of params) {
        var _name = typeof param === "string" ? param : param.name;
        if (paramNames.has(_name)) {
          throw new Error('Duplicate parameter name "'.concat(_name, '"'));
        } else {
          paramNames.add(_name);
        }
      }
      this.name = name25;
      this.params = params.map(function(param2) {
        return param2 && param2.name || param2;
      });
      this.types = params.map(function(param2) {
        return param2 && param2.type || "any";
      });
      this.expr = expr;
    }
    get type() {
      return name10;
    }
    get isFunctionAssignmentNode() {
      return true;
    }
    /**
     * Compile a node into a JavaScript function.
     * This basically pre-calculates as much as possible and only leaves open
     * calculations which depend on a dynamic scope with variables.
     * @param {Object} math     Math.js namespace with functions and constants.
     * @param {Object} argNames An object with argument names as key and `true`
     *                          as value. Used in the SymbolNode to optimize
     *                          for arguments from user assigned functions
     *                          (see FunctionAssignmentNode) or special symbols
     *                          like `end` (see IndexNode).
     * @return {function} Returns a function which can be called like:
     *                        evalNode(scope: Object, args: Object, context: *)
     */
    _compile(math2, argNames) {
      var childArgNames = Object.create(argNames);
      forEach(this.params, function(param) {
        childArgNames[param] = true;
      });
      var expr = this.expr;
      var evalExpr = expr._compile(math2, childArgNames);
      var name25 = this.name;
      var params = this.params;
      var signature = join(this.types, ",");
      var syntax = name25 + "(" + join(this.params, ", ") + ")";
      return function evalFunctionAssignmentNode(scope, args, context) {
        var signatures = {};
        signatures[signature] = function() {
          var childArgs = Object.create(args);
          for (var i = 0; i < params.length; i++) {
            childArgs[params[i]] = arguments[i];
          }
          return evalExpr(scope, childArgs, context);
        };
        var fn = typed(name25, signatures);
        fn.syntax = syntax;
        fn.expr = expr.toString();
        scope.set(name25, fn);
        return fn;
      };
    }
    /**
     * Execute a callback for each of the child nodes of this node
     * @param {function(child: Node, path: string, parent: Node)} callback
     */
    forEach(callback) {
      callback(this.expr, "expr", this);
    }
    /**
     * Create a new FunctionAssignmentNode whose children are the results of
     * calling the provided callback function for each child of the original
     * node.
     * @param {function(child: Node, path: string, parent: Node): Node} callback
     * @returns {FunctionAssignmentNode} Returns a transformed copy of the node
     */
    map(callback) {
      var expr = this._ifNode(callback(this.expr, "expr", this));
      return new FunctionAssignmentNode(this.name, this.params.slice(0), expr);
    }
    /**
     * Create a clone of this node, a shallow copy
     * @return {FunctionAssignmentNode}
     */
    clone() {
      return new FunctionAssignmentNode(this.name, this.params.slice(0), this.expr);
    }
    /**
     * get string representation
     * @param {Object} options
     * @return {string} str
     */
    _toString(options) {
      var parenthesis = options && options.parenthesis ? options.parenthesis : "keep";
      var expr = this.expr.toString(options);
      if (needParenthesis(this, parenthesis, options && options.implicit)) {
        expr = "(" + expr + ")";
      }
      return this.name + "(" + this.params.join(", ") + ") = " + expr;
    }
    /**
     * Get a JSON representation of the node
     * @returns {Object}
     */
    toJSON() {
      var types = this.types;
      return {
        mathjs: name10,
        name: this.name,
        params: this.params.map(function(param, index) {
          return {
            name: param,
            type: types[index]
          };
        }),
        expr: this.expr
      };
    }
    /**
     * Instantiate an FunctionAssignmentNode from its JSON representation
     * @param {Object} json
     *     An object structured like
     *     ```
     *     {"mathjs": "FunctionAssignmentNode",
     *      name: ..., params: ..., expr: ...}
     *     ```
     *     where mathjs is optional
     * @returns {FunctionAssignmentNode}
     */
    static fromJSON(json) {
      return new FunctionAssignmentNode(json.name, json.params, json.expr);
    }
    /**
     * get HTML representation
     * @param {Object} options
     * @return {string} str
     */
    _toHTML(options) {
      var parenthesis = options && options.parenthesis ? options.parenthesis : "keep";
      var params = [];
      for (var i = 0; i < this.params.length; i++) {
        params.push('<span class="math-symbol math-parameter">' + escape(this.params[i]) + "</span>");
      }
      var expr = this.expr.toHTML(options);
      if (needParenthesis(this, parenthesis, options && options.implicit)) {
        expr = '<span class="math-parenthesis math-round-parenthesis">(</span>' + expr + '<span class="math-parenthesis math-round-parenthesis">)</span>';
      }
      return '<span class="math-function">' + escape(this.name) + '</span><span class="math-parenthesis math-round-parenthesis">(</span>' + params.join('<span class="math-separator">,</span>') + '<span class="math-parenthesis math-round-parenthesis">)</span><span class="math-operator math-assignment-operator math-variable-assignment-operator math-binary-operator">=</span>' + expr;
    }
    /**
     * get LaTeX representation
     * @param {Object} options
     * @return {string} str
     */
    _toTex(options) {
      var parenthesis = options && options.parenthesis ? options.parenthesis : "keep";
      var expr = this.expr.toTex(options);
      if (needParenthesis(this, parenthesis, options && options.implicit)) {
        expr = "\\left(".concat(expr, "\\right)");
      }
      return "\\mathrm{" + this.name + "}\\left(" + this.params.map(toSymbol).join(",") + "\\right)=" + expr;
    }
  }
  _defineProperty(FunctionAssignmentNode, "name", name10);
  return FunctionAssignmentNode;
}, {
  isClass: true,
  isNode: true
});

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/expression/node/IndexNode.js
var name11 = "IndexNode";
var dependencies12 = ["Node", "size"];
var createIndexNode = /* @__PURE__ */ factory(name11, dependencies12, (_ref) => {
  var {
    Node,
    size
  } = _ref;
  class IndexNode extends Node {
    /**
     * @constructor IndexNode
     * @extends Node
     *
     * Describes a subset of a matrix or an object property.
     * Cannot be used on its own, needs to be used within an AccessorNode or
     * AssignmentNode.
     *
     * @param {Node[]} dimensions
     * @param {boolean} [dotNotation=false]
     *     Optional property describing whether this index was written using dot
     *     notation like `a.b`, or using bracket notation like `a["b"]`
     *     (which is the default). This property is used for string conversion.
     */
    constructor(dimensions, dotNotation) {
      super();
      this.dimensions = dimensions;
      this.dotNotation = dotNotation || false;
      if (!Array.isArray(dimensions) || !dimensions.every(isNode)) {
        throw new TypeError('Array containing Nodes expected for parameter "dimensions"');
      }
      if (this.dotNotation && !this.isObjectProperty()) {
        throw new Error("dotNotation only applicable for object properties");
      }
    }
    get type() {
      return name11;
    }
    get isIndexNode() {
      return true;
    }
    /**
     * Compile a node into a JavaScript function.
     * This basically pre-calculates as much as possible and only leaves open
     * calculations which depend on a dynamic scope with variables.
     * @param {Object} math     Math.js namespace with functions and constants.
     * @param {Object} argNames An object with argument names as key and `true`
     *                          as value. Used in the SymbolNode to optimize
     *                          for arguments from user assigned functions
     *                          (see FunctionAssignmentNode) or special symbols
     *                          like `end` (see IndexNode).
     * @return {function} Returns a function which can be called like:
     *                        evalNode(scope: Object, args: Object, context: *)
     */
    _compile(math2, argNames) {
      var evalDimensions = map(this.dimensions, function(dimension, i) {
        var needsEnd = dimension.filter((node) => node.isSymbolNode && node.name === "end").length > 0;
        if (needsEnd) {
          var childArgNames = Object.create(argNames);
          childArgNames.end = true;
          var _evalDimension = dimension._compile(math2, childArgNames);
          return function evalDimension(scope, args, context) {
            if (!isMatrix(context) && !isArray(context) && !isString(context)) {
              throw new TypeError('Cannot resolve "end": context must be a Matrix, Array, or string but is ' + typeOf(context));
            }
            var s = size(context);
            var childArgs = Object.create(args);
            childArgs.end = s[i];
            return _evalDimension(scope, childArgs, context);
          };
        } else {
          return dimension._compile(math2, argNames);
        }
      });
      var index = getSafeProperty(math2, "index");
      return function evalIndexNode(scope, args, context) {
        var dimensions = map(evalDimensions, function(evalDimension) {
          return evalDimension(scope, args, context);
        });
        return index(...dimensions);
      };
    }
    /**
     * Execute a callback for each of the child nodes of this node
     * @param {function(child: Node, path: string, parent: Node)} callback
     */
    forEach(callback) {
      for (var i = 0; i < this.dimensions.length; i++) {
        callback(this.dimensions[i], "dimensions[" + i + "]", this);
      }
    }
    /**
     * Create a new IndexNode whose children are the results of calling
     * the provided callback function for each child of the original node.
     * @param {function(child: Node, path: string, parent: Node): Node} callback
     * @returns {IndexNode} Returns a transformed copy of the node
     */
    map(callback) {
      var dimensions = [];
      for (var i = 0; i < this.dimensions.length; i++) {
        dimensions[i] = this._ifNode(callback(this.dimensions[i], "dimensions[" + i + "]", this));
      }
      return new IndexNode(dimensions, this.dotNotation);
    }
    /**
     * Create a clone of this node, a shallow copy
     * @return {IndexNode}
     */
    clone() {
      return new IndexNode(this.dimensions.slice(0), this.dotNotation);
    }
    /**
     * Test whether this IndexNode contains a single property name
     * @return {boolean}
     */
    isObjectProperty() {
      return this.dimensions.length === 1 && isConstantNode(this.dimensions[0]) && typeof this.dimensions[0].value === "string";
    }
    /**
     * Returns the property name if IndexNode contains a property.
     * If not, returns null.
     * @return {string | null}
     */
    getObjectProperty() {
      return this.isObjectProperty() ? this.dimensions[0].value : null;
    }
    /**
     * Get string representation
     * @param {Object} options
     * @return {string} str
     */
    _toString(options) {
      return this.dotNotation ? "." + this.getObjectProperty() : "[" + this.dimensions.join(", ") + "]";
    }
    /**
     * Get a JSON representation of the node
     * @returns {Object}
     */
    toJSON() {
      return {
        mathjs: name11,
        dimensions: this.dimensions,
        dotNotation: this.dotNotation
      };
    }
    /**
     * Instantiate an IndexNode from its JSON representation
     * @param {Object} json
     *     An object structured like
     *     `{"mathjs": "IndexNode", dimensions: [...], dotNotation: false}`,
     *     where mathjs is optional
     * @returns {IndexNode}
     */
    static fromJSON(json) {
      return new IndexNode(json.dimensions, json.dotNotation);
    }
    /**
     * Get HTML representation
     * @param {Object} options
     * @return {string} str
     */
    _toHTML(options) {
      var dimensions = [];
      for (var i = 0; i < this.dimensions.length; i++) {
        dimensions[i] = this.dimensions[i].toHTML();
      }
      if (this.dotNotation) {
        return '<span class="math-operator math-accessor-operator">.</span><span class="math-symbol math-property">' + escape(this.getObjectProperty()) + "</span>";
      } else {
        return '<span class="math-parenthesis math-square-parenthesis">[</span>' + dimensions.join('<span class="math-separator">,</span>') + '<span class="math-parenthesis math-square-parenthesis">]</span>';
      }
    }
    /**
     * Get LaTeX representation
     * @param {Object} options
     * @return {string} str
     */
    _toTex(options) {
      var dimensions = this.dimensions.map(function(range) {
        return range.toTex(options);
      });
      return this.dotNotation ? "." + this.getObjectProperty() : "_{" + dimensions.join(",") + "}";
    }
  }
  _defineProperty(IndexNode, "name", name11);
  return IndexNode;
}, {
  isClass: true,
  isNode: true
});

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/expression/node/ObjectNode.js
var name12 = "ObjectNode";
var dependencies13 = ["Node"];
var createObjectNode = /* @__PURE__ */ factory(name12, dependencies13, (_ref) => {
  var {
    Node
  } = _ref;
  class ObjectNode extends Node {
    /**
     * @constructor ObjectNode
     * @extends {Node}
     * Holds an object with keys/values
     * @param {Object.<string, Node>} [properties]   object with key/value pairs
     */
    constructor(properties2) {
      super();
      this.properties = properties2 || {};
      if (properties2) {
        if (!(typeof properties2 === "object") || !Object.keys(properties2).every(function(key) {
          return isNode(properties2[key]);
        })) {
          throw new TypeError("Object containing Nodes expected");
        }
      }
    }
    get type() {
      return name12;
    }
    get isObjectNode() {
      return true;
    }
    /**
     * Compile a node into a JavaScript function.
     * This basically pre-calculates as much as possible and only leaves open
     * calculations which depend on a dynamic scope with variables.
     * @param {Object} math     Math.js namespace with functions and constants.
     * @param {Object} argNames An object with argument names as key and `true`
     *                          as value. Used in the SymbolNode to optimize
     *                          for arguments from user assigned functions
     *                          (see FunctionAssignmentNode) or special symbols
     *                          like `end` (see IndexNode).
     * @return {function} Returns a function which can be called like:
     *                        evalNode(scope: Object, args: Object, context: *)
     */
    _compile(math2, argNames) {
      var evalEntries = {};
      for (var key in this.properties) {
        if (hasOwnProperty(this.properties, key)) {
          var stringifiedKey = stringify(key);
          var parsedKey = JSON.parse(stringifiedKey);
          var prop = getSafeProperty(this.properties, key);
          evalEntries[parsedKey] = prop._compile(math2, argNames);
        }
      }
      return function evalObjectNode(scope, args, context) {
        var obj = {};
        for (var _key in evalEntries) {
          if (hasOwnProperty(evalEntries, _key)) {
            obj[_key] = evalEntries[_key](scope, args, context);
          }
        }
        return obj;
      };
    }
    /**
     * Execute a callback for each of the child nodes of this node
     * @param {function(child: Node, path: string, parent: Node)} callback
     */
    forEach(callback) {
      for (var key in this.properties) {
        if (hasOwnProperty(this.properties, key)) {
          callback(this.properties[key], "properties[" + stringify(key) + "]", this);
        }
      }
    }
    /**
     * Create a new ObjectNode whose children are the results of calling
     * the provided callback function for each child of the original node.
     * @param {function(child: Node, path: string, parent: Node): Node} callback
     * @returns {ObjectNode} Returns a transformed copy of the node
     */
    map(callback) {
      var properties2 = {};
      for (var key in this.properties) {
        if (hasOwnProperty(this.properties, key)) {
          properties2[key] = this._ifNode(callback(this.properties[key], "properties[" + stringify(key) + "]", this));
        }
      }
      return new ObjectNode(properties2);
    }
    /**
     * Create a clone of this node, a shallow copy
     * @return {ObjectNode}
     */
    clone() {
      var properties2 = {};
      for (var key in this.properties) {
        if (hasOwnProperty(this.properties, key)) {
          properties2[key] = this.properties[key];
        }
      }
      return new ObjectNode(properties2);
    }
    /**
     * Get string representation
     * @param {Object} options
     * @return {string} str
     * @override
     */
    _toString(options) {
      var entries = [];
      for (var key in this.properties) {
        if (hasOwnProperty(this.properties, key)) {
          entries.push(stringify(key) + ": " + this.properties[key].toString(options));
        }
      }
      return "{" + entries.join(", ") + "}";
    }
    /**
     * Get a JSON representation of the node
     * @returns {Object}
     */
    toJSON() {
      return {
        mathjs: name12,
        properties: this.properties
      };
    }
    /**
     * Instantiate an OperatorNode from its JSON representation
     * @param {Object} json  An object structured like
     *                       `{"mathjs": "ObjectNode", "properties": {...}}`,
     *                       where mathjs is optional
     * @returns {ObjectNode}
     */
    static fromJSON(json) {
      return new ObjectNode(json.properties);
    }
    /**
     * Get HTML representation
     * @param {Object} options
     * @return {string} str
     * @override
     */
    _toHTML(options) {
      var entries = [];
      for (var key in this.properties) {
        if (hasOwnProperty(this.properties, key)) {
          entries.push('<span class="math-symbol math-property">' + escape(key) + '</span><span class="math-operator math-assignment-operator math-property-assignment-operator math-binary-operator">:</span>' + this.properties[key].toHTML(options));
        }
      }
      return '<span class="math-parenthesis math-curly-parenthesis">{</span>' + entries.join('<span class="math-separator">,</span>') + '<span class="math-parenthesis math-curly-parenthesis">}</span>';
    }
    /**
     * Get LaTeX representation
     * @param {Object} options
     * @return {string} str
     */
    _toTex(options) {
      var entries = [];
      for (var key in this.properties) {
        if (hasOwnProperty(this.properties, key)) {
          entries.push("\\mathbf{" + key + ":} & " + this.properties[key].toTex(options) + "\\\\");
        }
      }
      var tex = "\\left\\{\\begin{array}{ll}" + entries.join("\n") + "\\end{array}\\right\\}";
      return tex;
    }
  }
  _defineProperty(ObjectNode, "name", name12);
  return ObjectNode;
}, {
  isClass: true,
  isNode: true
});

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/utils/scope.js
function createSubScope(parentScope, args) {
  return new PartitionedMap(parentScope, new ObjectWrappingMap(args), new Set(Object.keys(args)));
}

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/expression/node/OperatorNode.js
var name13 = "OperatorNode";
var dependencies14 = ["Node"];
var createOperatorNode = /* @__PURE__ */ factory(name13, dependencies14, (_ref) => {
  var {
    Node
  } = _ref;
  function startsWithConstant(expr, parenthesis) {
    var curNode = expr;
    if (parenthesis === "auto") {
      while (isParenthesisNode(curNode)) curNode = curNode.content;
    }
    if (isConstantNode(curNode)) return true;
    if (isOperatorNode(curNode)) {
      return startsWithConstant(curNode.args[0], parenthesis);
    }
    return false;
  }
  function calculateNecessaryParentheses(root, parenthesis, implicit, args, latex) {
    var precedence = getPrecedence(root, parenthesis, implicit);
    var associativity = getAssociativity(root, parenthesis);
    if (parenthesis === "all" || args.length > 2 && root.getIdentifier() !== "OperatorNode:add" && root.getIdentifier() !== "OperatorNode:multiply") {
      return args.map(function(arg) {
        switch (arg.getContent().type) {
          // Nodes that don't need extra parentheses
          case "ArrayNode":
          case "ConstantNode":
          case "SymbolNode":
          case "ParenthesisNode":
            return false;
          default:
            return true;
        }
      });
    }
    var result;
    switch (args.length) {
      case 0:
        result = [];
        break;
      case 1:
        {
          var operandPrecedence = getPrecedence(args[0], parenthesis, implicit, root);
          if (latex && operandPrecedence !== null) {
            var operandIdentifier;
            var rootIdentifier;
            if (parenthesis === "keep") {
              operandIdentifier = args[0].getIdentifier();
              rootIdentifier = root.getIdentifier();
            } else {
              operandIdentifier = args[0].getContent().getIdentifier();
              rootIdentifier = root.getContent().getIdentifier();
            }
            if (properties[precedence][rootIdentifier].latexLeftParens === false) {
              result = [false];
              break;
            }
            if (properties[operandPrecedence][operandIdentifier].latexParens === false) {
              result = [false];
              break;
            }
          }
          if (operandPrecedence === null) {
            result = [false];
            break;
          }
          if (operandPrecedence <= precedence) {
            result = [true];
            break;
          }
          result = [false];
        }
        break;
      case 2:
        {
          var lhsParens;
          var lhsPrecedence = getPrecedence(args[0], parenthesis, implicit, root);
          var assocWithLhs = isAssociativeWith(root, args[0], parenthesis);
          if (lhsPrecedence === null) {
            lhsParens = false;
          } else if (lhsPrecedence === precedence && associativity === "right" && !assocWithLhs) {
            lhsParens = true;
          } else if (lhsPrecedence < precedence) {
            lhsParens = true;
          } else {
            lhsParens = false;
          }
          var rhsParens;
          var rhsPrecedence = getPrecedence(args[1], parenthesis, implicit, root);
          var assocWithRhs = isAssociativeWith(root, args[1], parenthesis);
          if (rhsPrecedence === null) {
            rhsParens = false;
          } else if (rhsPrecedence === precedence && associativity === "left" && !assocWithRhs) {
            rhsParens = true;
          } else if (rhsPrecedence < precedence) {
            rhsParens = true;
          } else {
            rhsParens = false;
          }
          if (latex) {
            var _rootIdentifier;
            var lhsIdentifier;
            var rhsIdentifier;
            if (parenthesis === "keep") {
              _rootIdentifier = root.getIdentifier();
              lhsIdentifier = root.args[0].getIdentifier();
              rhsIdentifier = root.args[1].getIdentifier();
            } else {
              _rootIdentifier = root.getContent().getIdentifier();
              lhsIdentifier = root.args[0].getContent().getIdentifier();
              rhsIdentifier = root.args[1].getContent().getIdentifier();
            }
            if (lhsPrecedence !== null) {
              if (properties[precedence][_rootIdentifier].latexLeftParens === false) {
                lhsParens = false;
              }
              if (properties[lhsPrecedence][lhsIdentifier].latexParens === false) {
                lhsParens = false;
              }
            }
            if (rhsPrecedence !== null) {
              if (properties[precedence][_rootIdentifier].latexRightParens === false) {
                rhsParens = false;
              }
              if (properties[rhsPrecedence][rhsIdentifier].latexParens === false) {
                rhsParens = false;
              }
            }
          }
          result = [lhsParens, rhsParens];
        }
        break;
      default:
        if (root.getIdentifier() === "OperatorNode:add" || root.getIdentifier() === "OperatorNode:multiply") {
          result = args.map(function(arg) {
            var argPrecedence = getPrecedence(arg, parenthesis, implicit, root);
            var assocWithArg = isAssociativeWith(root, arg, parenthesis);
            var argAssociativity = getAssociativity(arg, parenthesis);
            if (argPrecedence === null) {
              return false;
            } else if (precedence === argPrecedence && associativity === argAssociativity && !assocWithArg) {
              return true;
            } else if (argPrecedence < precedence) {
              return true;
            }
            return false;
          });
        }
        break;
    }
    if (args.length >= 2 && root.getIdentifier() === "OperatorNode:multiply" && root.implicit && parenthesis !== "all" && implicit === "hide") {
      for (var i = 1; i < result.length; ++i) {
        if (startsWithConstant(args[i], parenthesis) && !result[i - 1] && (parenthesis !== "keep" || !isParenthesisNode(args[i - 1]))) {
          result[i] = true;
        }
      }
    }
    return result;
  }
  class OperatorNode extends Node {
    /**
     * @constructor OperatorNode
     * @extends {Node}
     * An operator with two arguments, like 2+3
     *
     * @param {string} op           Operator name, for example '+'
     * @param {string} fn           Function name, for example 'add'
     * @param {Node[]} args         Operator arguments
     * @param {boolean} [implicit]  Is this an implicit multiplication?
     * @param {boolean} [isPercentage] Is this an percentage Operation?
     */
    constructor(op, fn, args, implicit, isPercentage) {
      super();
      if (typeof op !== "string") {
        throw new TypeError('string expected for parameter "op"');
      }
      if (typeof fn !== "string") {
        throw new TypeError('string expected for parameter "fn"');
      }
      if (!Array.isArray(args) || !args.every(isNode)) {
        throw new TypeError('Array containing Nodes expected for parameter "args"');
      }
      this.implicit = implicit === true;
      this.isPercentage = isPercentage === true;
      this.op = op;
      this.fn = fn;
      this.args = args || [];
    }
    get type() {
      return name13;
    }
    get isOperatorNode() {
      return true;
    }
    /**
     * Compile a node into a JavaScript function.
     * This basically pre-calculates as much as possible and only leaves open
     * calculations which depend on a dynamic scope with variables.
     * @param {Object} math     Math.js namespace with functions and constants.
     * @param {Object} argNames An object with argument names as key and `true`
     *                          as value. Used in the SymbolNode to optimize
     *                          for arguments from user assigned functions
     *                          (see FunctionAssignmentNode) or special symbols
     *                          like `end` (see IndexNode).
     * @return {function} Returns a function which can be called like:
     *                        evalNode(scope: Object, args: Object, context: *)
     */
    _compile(math2, argNames) {
      if (typeof this.fn !== "string" || !isSafeMethod(math2, this.fn)) {
        if (!math2[this.fn]) {
          throw new Error("Function " + this.fn + ' missing in provided namespace "math"');
        } else {
          throw new Error('No access to function "' + this.fn + '"');
        }
      }
      var fn = getSafeProperty(math2, this.fn);
      var evalArgs = map(this.args, function(arg) {
        return arg._compile(math2, argNames);
      });
      if (typeof fn === "function" && fn.rawArgs === true) {
        var rawArgs = this.args;
        return function evalOperatorNode(scope, args, context) {
          return fn(rawArgs, math2, createSubScope(scope, args));
        };
      } else if (evalArgs.length === 1) {
        var evalArg0 = evalArgs[0];
        return function evalOperatorNode(scope, args, context) {
          return fn(evalArg0(scope, args, context));
        };
      } else if (evalArgs.length === 2) {
        var _evalArg = evalArgs[0];
        var evalArg1 = evalArgs[1];
        return function evalOperatorNode(scope, args, context) {
          return fn(_evalArg(scope, args, context), evalArg1(scope, args, context));
        };
      } else {
        return function evalOperatorNode(scope, args, context) {
          return fn.apply(null, map(evalArgs, function(evalArg) {
            return evalArg(scope, args, context);
          }));
        };
      }
    }
    /**
     * Execute a callback for each of the child nodes of this node
     * @param {function(child: Node, path: string, parent: Node)} callback
     */
    forEach(callback) {
      for (var i = 0; i < this.args.length; i++) {
        callback(this.args[i], "args[" + i + "]", this);
      }
    }
    /**
     * Create a new OperatorNode whose children are the results of calling
     * the provided callback function for each child of the original node.
     * @param {function(child: Node, path: string, parent: Node): Node} callback
     * @returns {OperatorNode} Returns a transformed copy of the node
     */
    map(callback) {
      var args = [];
      for (var i = 0; i < this.args.length; i++) {
        args[i] = this._ifNode(callback(this.args[i], "args[" + i + "]", this));
      }
      return new OperatorNode(this.op, this.fn, args, this.implicit, this.isPercentage);
    }
    /**
     * Create a clone of this node, a shallow copy
     * @return {OperatorNode}
     */
    clone() {
      return new OperatorNode(this.op, this.fn, this.args.slice(0), this.implicit, this.isPercentage);
    }
    /**
     * Check whether this is an unary OperatorNode:
     * has exactly one argument, like `-a`.
     * @return {boolean}
     *     Returns true when an unary operator node, false otherwise.
     */
    isUnary() {
      return this.args.length === 1;
    }
    /**
     * Check whether this is a binary OperatorNode:
     * has exactly two arguments, like `a + b`.
     * @return {boolean}
     *     Returns true when a binary operator node, false otherwise.
     */
    isBinary() {
      return this.args.length === 2;
    }
    /**
     * Get string representation.
     * @param {Object} options
     * @return {string} str
     */
    _toString(options) {
      var parenthesis = options && options.parenthesis ? options.parenthesis : "keep";
      var implicit = options && options.implicit ? options.implicit : "hide";
      var args = this.args;
      var parens = calculateNecessaryParentheses(this, parenthesis, implicit, args, false);
      if (args.length === 1) {
        var assoc = getAssociativity(this, parenthesis);
        var operand = args[0].toString(options);
        if (parens[0]) {
          operand = "(" + operand + ")";
        }
        var opIsNamed = /[a-zA-Z]+/.test(this.op);
        if (assoc === "right") {
          return this.op + (opIsNamed ? " " : "") + operand;
        } else if (assoc === "left") {
          return operand + (opIsNamed ? " " : "") + this.op;
        }
        return operand + this.op;
      } else if (args.length === 2) {
        var lhs = args[0].toString(options);
        var rhs = args[1].toString(options);
        if (parens[0]) {
          lhs = "(" + lhs + ")";
        }
        if (parens[1]) {
          rhs = "(" + rhs + ")";
        }
        if (this.implicit && this.getIdentifier() === "OperatorNode:multiply" && implicit === "hide") {
          return lhs + " " + rhs;
        }
        return lhs + " " + this.op + " " + rhs;
      } else if (args.length > 2 && (this.getIdentifier() === "OperatorNode:add" || this.getIdentifier() === "OperatorNode:multiply")) {
        var stringifiedArgs = args.map(function(arg, index) {
          arg = arg.toString(options);
          if (parens[index]) {
            arg = "(" + arg + ")";
          }
          return arg;
        });
        if (this.implicit && this.getIdentifier() === "OperatorNode:multiply" && implicit === "hide") {
          return stringifiedArgs.join(" ");
        }
        return stringifiedArgs.join(" " + this.op + " ");
      } else {
        return this.fn + "(" + this.args.join(", ") + ")";
      }
    }
    /**
     * Get a JSON representation of the node
     * @returns {Object}
     */
    toJSON() {
      return {
        mathjs: name13,
        op: this.op,
        fn: this.fn,
        args: this.args,
        implicit: this.implicit,
        isPercentage: this.isPercentage
      };
    }
    /**
     * Instantiate an OperatorNode from its JSON representation
     * @param {Object} json
     *     An object structured like
     *     ```
     *     {"mathjs": "OperatorNode",
     *      "op": "+", "fn": "add", "args": [...],
     *      "implicit": false,
     *      "isPercentage":false}
     *     ```
     *     where mathjs is optional
     * @returns {OperatorNode}
     */
    static fromJSON(json) {
      return new OperatorNode(json.op, json.fn, json.args, json.implicit, json.isPercentage);
    }
    /**
     * Get HTML representation.
     * @param {Object} options
     * @return {string} str
     */
    _toHTML(options) {
      var parenthesis = options && options.parenthesis ? options.parenthesis : "keep";
      var implicit = options && options.implicit ? options.implicit : "hide";
      var args = this.args;
      var parens = calculateNecessaryParentheses(this, parenthesis, implicit, args, false);
      if (args.length === 1) {
        var assoc = getAssociativity(this, parenthesis);
        var operand = args[0].toHTML(options);
        if (parens[0]) {
          operand = '<span class="math-parenthesis math-round-parenthesis">(</span>' + operand + '<span class="math-parenthesis math-round-parenthesis">)</span>';
        }
        if (assoc === "right") {
          return '<span class="math-operator math-unary-operator math-lefthand-unary-operator">' + escape(this.op) + "</span>" + operand;
        } else {
          return operand + '<span class="math-operator math-unary-operator math-righthand-unary-operator">' + escape(this.op) + "</span>";
        }
      } else if (args.length === 2) {
        var lhs = args[0].toHTML(options);
        var rhs = args[1].toHTML(options);
        if (parens[0]) {
          lhs = '<span class="math-parenthesis math-round-parenthesis">(</span>' + lhs + '<span class="math-parenthesis math-round-parenthesis">)</span>';
        }
        if (parens[1]) {
          rhs = '<span class="math-parenthesis math-round-parenthesis">(</span>' + rhs + '<span class="math-parenthesis math-round-parenthesis">)</span>';
        }
        if (this.implicit && this.getIdentifier() === "OperatorNode:multiply" && implicit === "hide") {
          return lhs + '<span class="math-operator math-binary-operator math-implicit-binary-operator"></span>' + rhs;
        }
        return lhs + '<span class="math-operator math-binary-operator math-explicit-binary-operator">' + escape(this.op) + "</span>" + rhs;
      } else {
        var stringifiedArgs = args.map(function(arg, index) {
          arg = arg.toHTML(options);
          if (parens[index]) {
            arg = '<span class="math-parenthesis math-round-parenthesis">(</span>' + arg + '<span class="math-parenthesis math-round-parenthesis">)</span>';
          }
          return arg;
        });
        if (args.length > 2 && (this.getIdentifier() === "OperatorNode:add" || this.getIdentifier() === "OperatorNode:multiply")) {
          if (this.implicit && this.getIdentifier() === "OperatorNode:multiply" && implicit === "hide") {
            return stringifiedArgs.join('<span class="math-operator math-binary-operator math-implicit-binary-operator"></span>');
          }
          return stringifiedArgs.join('<span class="math-operator math-binary-operator math-explicit-binary-operator">' + escape(this.op) + "</span>");
        } else {
          return '<span class="math-function">' + escape(this.fn) + '</span><span class="math-paranthesis math-round-parenthesis">(</span>' + stringifiedArgs.join('<span class="math-separator">,</span>') + '<span class="math-paranthesis math-round-parenthesis">)</span>';
        }
      }
    }
    /**
     * Get LaTeX representation
     * @param {Object} options
     * @return {string} str
     */
    _toTex(options) {
      var parenthesis = options && options.parenthesis ? options.parenthesis : "keep";
      var implicit = options && options.implicit ? options.implicit : "hide";
      var args = this.args;
      var parens = calculateNecessaryParentheses(this, parenthesis, implicit, args, true);
      var op = latexOperators[this.fn];
      op = typeof op === "undefined" ? this.op : op;
      if (args.length === 1) {
        var assoc = getAssociativity(this, parenthesis);
        var operand = args[0].toTex(options);
        if (parens[0]) {
          operand = "\\left(".concat(operand, "\\right)");
        }
        if (assoc === "right") {
          return op + operand;
        } else if (assoc === "left") {
          return operand + op;
        }
        return operand + op;
      } else if (args.length === 2) {
        var lhs = args[0];
        var lhsTex = lhs.toTex(options);
        if (parens[0]) {
          lhsTex = "\\left(".concat(lhsTex, "\\right)");
        }
        var rhs = args[1];
        var rhsTex = rhs.toTex(options);
        if (parens[1]) {
          rhsTex = "\\left(".concat(rhsTex, "\\right)");
        }
        var lhsIdentifier;
        if (parenthesis === "keep") {
          lhsIdentifier = lhs.getIdentifier();
        } else {
          lhsIdentifier = lhs.getContent().getIdentifier();
        }
        switch (this.getIdentifier()) {
          case "OperatorNode:divide":
            return op + "{" + lhsTex + "}{" + rhsTex + "}";
          case "OperatorNode:pow":
            lhsTex = "{" + lhsTex + "}";
            rhsTex = "{" + rhsTex + "}";
            switch (lhsIdentifier) {
              case "ConditionalNode":
              //
              case "OperatorNode:divide":
                lhsTex = "\\left(".concat(lhsTex, "\\right)");
            }
            break;
          case "OperatorNode:multiply":
            if (this.implicit && implicit === "hide") {
              return lhsTex + "~" + rhsTex;
            }
        }
        return lhsTex + op + rhsTex;
      } else if (args.length > 2 && (this.getIdentifier() === "OperatorNode:add" || this.getIdentifier() === "OperatorNode:multiply")) {
        var texifiedArgs = args.map(function(arg, index) {
          arg = arg.toTex(options);
          if (parens[index]) {
            arg = "\\left(".concat(arg, "\\right)");
          }
          return arg;
        });
        if (this.getIdentifier() === "OperatorNode:multiply" && this.implicit && implicit === "hide") {
          return texifiedArgs.join("~");
        }
        return texifiedArgs.join(op);
      } else {
        return "\\mathrm{" + this.fn + "}\\left(" + args.map(function(arg) {
          return arg.toTex(options);
        }).join(",") + "\\right)";
      }
    }
    /**
     * Get identifier.
     * @return {string}
     */
    getIdentifier() {
      return this.type + ":" + this.fn;
    }
  }
  _defineProperty(OperatorNode, "name", name13);
  return OperatorNode;
}, {
  isClass: true,
  isNode: true
});

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/expression/node/ParenthesisNode.js
var name14 = "ParenthesisNode";
var dependencies15 = ["Node"];
var createParenthesisNode = /* @__PURE__ */ factory(name14, dependencies15, (_ref) => {
  var {
    Node
  } = _ref;
  class ParenthesisNode extends Node {
    /**
     * @constructor ParenthesisNode
     * @extends {Node}
     * A parenthesis node describes manual parenthesis from the user input
     * @param {Node} content
     * @extends {Node}
     */
    constructor(content) {
      super();
      if (!isNode(content)) {
        throw new TypeError('Node expected for parameter "content"');
      }
      this.content = content;
    }
    get type() {
      return name14;
    }
    get isParenthesisNode() {
      return true;
    }
    /**
     * Compile a node into a JavaScript function.
     * This basically pre-calculates as much as possible and only leaves open
     * calculations which depend on a dynamic scope with variables.
     * @param {Object} math     Math.js namespace with functions and constants.
     * @param {Object} argNames An object with argument names as key and `true`
     *                          as value. Used in the SymbolNode to optimize
     *                          for arguments from user assigned functions
     *                          (see FunctionAssignmentNode) or special symbols
     *                          like `end` (see IndexNode).
     * @return {function} Returns a function which can be called like:
     *                        evalNode(scope: Object, args: Object, context: *)
     */
    _compile(math2, argNames) {
      return this.content._compile(math2, argNames);
    }
    /**
     * Get the content of the current Node.
     * @return {Node} content
     * @override
     **/
    getContent() {
      return this.content.getContent();
    }
    /**
     * Execute a callback for each of the child nodes of this node
     * @param {function(child: Node, path: string, parent: Node)} callback
     */
    forEach(callback) {
      callback(this.content, "content", this);
    }
    /**
     * Create a new ParenthesisNode whose child is the result of calling
     * the provided callback function on the child of this node.
     * @param {function(child: Node, path: string, parent: Node) : Node} callback
     * @returns {ParenthesisNode} Returns a clone of the node
     */
    map(callback) {
      var content = callback(this.content, "content", this);
      return new ParenthesisNode(content);
    }
    /**
     * Create a clone of this node, a shallow copy
     * @return {ParenthesisNode}
     */
    clone() {
      return new ParenthesisNode(this.content);
    }
    /**
     * Get string representation
     * @param {Object} options
     * @return {string} str
     * @override
     */
    _toString(options) {
      if (!options || options && !options.parenthesis || options && options.parenthesis === "keep") {
        return "(" + this.content.toString(options) + ")";
      }
      return this.content.toString(options);
    }
    /**
     * Get a JSON representation of the node
     * @returns {Object}
     */
    toJSON() {
      return {
        mathjs: name14,
        content: this.content
      };
    }
    /**
     * Instantiate an ParenthesisNode from its JSON representation
     * @param {Object} json  An object structured like
     *                       `{"mathjs": "ParenthesisNode", "content": ...}`,
     *                       where mathjs is optional
     * @returns {ParenthesisNode}
     */
    static fromJSON(json) {
      return new ParenthesisNode(json.content);
    }
    /**
     * Get HTML representation
     * @param {Object} options
     * @return {string} str
     * @override
     */
    _toHTML(options) {
      if (!options || options && !options.parenthesis || options && options.parenthesis === "keep") {
        return '<span class="math-parenthesis math-round-parenthesis">(</span>' + this.content.toHTML(options) + '<span class="math-parenthesis math-round-parenthesis">)</span>';
      }
      return this.content.toHTML(options);
    }
    /**
     * Get LaTeX representation
     * @param {Object} options
     * @return {string} str
     * @override
     */
    _toTex(options) {
      if (!options || options && !options.parenthesis || options && options.parenthesis === "keep") {
        return "\\left(".concat(this.content.toTex(options), "\\right)");
      }
      return this.content.toTex(options);
    }
  }
  _defineProperty(ParenthesisNode, "name", name14);
  return ParenthesisNode;
}, {
  isClass: true,
  isNode: true
});

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/expression/node/RangeNode.js
var name15 = "RangeNode";
var dependencies16 = ["Node"];
var createRangeNode = /* @__PURE__ */ factory(name15, dependencies16, (_ref) => {
  var {
    Node
  } = _ref;
  function calculateNecessaryParentheses(node, parenthesis, implicit) {
    var precedence = getPrecedence(node, parenthesis, implicit);
    var parens = {};
    var startPrecedence = getPrecedence(node.start, parenthesis, implicit);
    parens.start = startPrecedence !== null && startPrecedence <= precedence || parenthesis === "all";
    if (node.step) {
      var stepPrecedence = getPrecedence(node.step, parenthesis, implicit);
      parens.step = stepPrecedence !== null && stepPrecedence <= precedence || parenthesis === "all";
    }
    var endPrecedence = getPrecedence(node.end, parenthesis, implicit);
    parens.end = endPrecedence !== null && endPrecedence <= precedence || parenthesis === "all";
    return parens;
  }
  class RangeNode extends Node {
    /**
     * @constructor RangeNode
     * @extends {Node}
     * create a range
     * @param {Node} start  included lower-bound
     * @param {Node} end    included upper-bound
     * @param {Node} [step] optional step
     */
    constructor(start, end, step) {
      super();
      if (!isNode(start)) throw new TypeError("Node expected");
      if (!isNode(end)) throw new TypeError("Node expected");
      if (step && !isNode(step)) throw new TypeError("Node expected");
      if (arguments.length > 3) throw new Error("Too many arguments");
      this.start = start;
      this.end = end;
      this.step = step || null;
    }
    get type() {
      return name15;
    }
    get isRangeNode() {
      return true;
    }
    /**
     * Check whether the RangeNode needs the `end` symbol to be defined.
     * This end is the size of the Matrix in current dimension.
     * @return {boolean}
     */
    needsEnd() {
      var endSymbols = this.filter(function(node) {
        return isSymbolNode(node) && node.name === "end";
      });
      return endSymbols.length > 0;
    }
    /**
     * Compile a node into a JavaScript function.
     * This basically pre-calculates as much as possible and only leaves open
     * calculations which depend on a dynamic scope with variables.
     * @param {Object} math     Math.js namespace with functions and constants.
     * @param {Object} argNames An object with argument names as key and `true`
     *                          as value. Used in the SymbolNode to optimize
     *                          for arguments from user assigned functions
     *                          (see FunctionAssignmentNode) or special symbols
     *                          like `end` (see IndexNode).
     * @return {function} Returns a function which can be called like:
     *                        evalNode(scope: Object, args: Object, context: *)
     */
    _compile(math2, argNames) {
      var range = math2.range;
      var evalStart = this.start._compile(math2, argNames);
      var evalEnd = this.end._compile(math2, argNames);
      if (this.step) {
        var evalStep = this.step._compile(math2, argNames);
        return function evalRangeNode(scope, args, context) {
          return range(evalStart(scope, args, context), evalEnd(scope, args, context), evalStep(scope, args, context));
        };
      } else {
        return function evalRangeNode(scope, args, context) {
          return range(evalStart(scope, args, context), evalEnd(scope, args, context));
        };
      }
    }
    /**
     * Execute a callback for each of the child nodes of this node
     * @param {function(child: Node, path: string, parent: Node)} callback
     */
    forEach(callback) {
      callback(this.start, "start", this);
      callback(this.end, "end", this);
      if (this.step) {
        callback(this.step, "step", this);
      }
    }
    /**
     * Create a new RangeNode whose children are the results of calling
     * the provided callback function for each child of the original node.
     * @param {function(child: Node, path: string, parent: Node): Node} callback
     * @returns {RangeNode} Returns a transformed copy of the node
     */
    map(callback) {
      return new RangeNode(this._ifNode(callback(this.start, "start", this)), this._ifNode(callback(this.end, "end", this)), this.step && this._ifNode(callback(this.step, "step", this)));
    }
    /**
     * Create a clone of this node, a shallow copy
     * @return {RangeNode}
     */
    clone() {
      return new RangeNode(this.start, this.end, this.step && this.step);
    }
    /**
     * Get string representation
     * @param {Object} options
     * @return {string} str
     */
    _toString(options) {
      var parenthesis = options && options.parenthesis ? options.parenthesis : "keep";
      var parens = calculateNecessaryParentheses(this, parenthesis, options && options.implicit);
      var str;
      var start = this.start.toString(options);
      if (parens.start) {
        start = "(" + start + ")";
      }
      str = start;
      if (this.step) {
        var step = this.step.toString(options);
        if (parens.step) {
          step = "(" + step + ")";
        }
        str += ":" + step;
      }
      var end = this.end.toString(options);
      if (parens.end) {
        end = "(" + end + ")";
      }
      str += ":" + end;
      return str;
    }
    /**
     * Get a JSON representation of the node
     * @returns {Object}
     */
    toJSON() {
      return {
        mathjs: name15,
        start: this.start,
        end: this.end,
        step: this.step
      };
    }
    /**
     * Instantiate an RangeNode from its JSON representation
     * @param {Object} json
     *     An object structured like
     *     `{"mathjs": "RangeNode", "start": ..., "end": ..., "step": ...}`,
     *     where mathjs is optional
     * @returns {RangeNode}
     */
    static fromJSON(json) {
      return new RangeNode(json.start, json.end, json.step);
    }
    /**
     * Get HTML representation
     * @param {Object} options
     * @return {string} str
     */
    _toHTML(options) {
      var parenthesis = options && options.parenthesis ? options.parenthesis : "keep";
      var parens = calculateNecessaryParentheses(this, parenthesis, options && options.implicit);
      var str;
      var start = this.start.toHTML(options);
      if (parens.start) {
        start = '<span class="math-parenthesis math-round-parenthesis">(</span>' + start + '<span class="math-parenthesis math-round-parenthesis">)</span>';
      }
      str = start;
      if (this.step) {
        var step = this.step.toHTML(options);
        if (parens.step) {
          step = '<span class="math-parenthesis math-round-parenthesis">(</span>' + step + '<span class="math-parenthesis math-round-parenthesis">)</span>';
        }
        str += '<span class="math-operator math-range-operator">:</span>' + step;
      }
      var end = this.end.toHTML(options);
      if (parens.end) {
        end = '<span class="math-parenthesis math-round-parenthesis">(</span>' + end + '<span class="math-parenthesis math-round-parenthesis">)</span>';
      }
      str += '<span class="math-operator math-range-operator">:</span>' + end;
      return str;
    }
    /**
     * Get LaTeX representation
     * @params {Object} options
     * @return {string} str
     */
    _toTex(options) {
      var parenthesis = options && options.parenthesis ? options.parenthesis : "keep";
      var parens = calculateNecessaryParentheses(this, parenthesis, options && options.implicit);
      var str = this.start.toTex(options);
      if (parens.start) {
        str = "\\left(".concat(str, "\\right)");
      }
      if (this.step) {
        var step = this.step.toTex(options);
        if (parens.step) {
          step = "\\left(".concat(step, "\\right)");
        }
        str += ":" + step;
      }
      var end = this.end.toTex(options);
      if (parens.end) {
        end = "\\left(".concat(end, "\\right)");
      }
      str += ":" + end;
      return str;
    }
  }
  _defineProperty(RangeNode, "name", name15);
  return RangeNode;
}, {
  isClass: true,
  isNode: true
});

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/expression/node/RelationalNode.js
var name16 = "RelationalNode";
var dependencies17 = ["Node"];
var createRelationalNode = /* @__PURE__ */ factory(name16, dependencies17, (_ref) => {
  var {
    Node
  } = _ref;
  var operatorMap = {
    equal: "==",
    unequal: "!=",
    smaller: "<",
    larger: ">",
    smallerEq: "<=",
    largerEq: ">="
  };
  class RelationalNode extends Node {
    /**
     * A node representing a chained conditional expression, such as 'x > y > z'
     *
     * @param {String[]} conditionals
     *     An array of conditional operators used to compare the parameters
     * @param {Node[]} params
     *     The parameters that will be compared
     *
     * @constructor RelationalNode
     * @extends {Node}
     */
    constructor(conditionals, params) {
      super();
      if (!Array.isArray(conditionals)) {
        throw new TypeError("Parameter conditionals must be an array");
      }
      if (!Array.isArray(params)) {
        throw new TypeError("Parameter params must be an array");
      }
      if (conditionals.length !== params.length - 1) {
        throw new TypeError("Parameter params must contain exactly one more element than parameter conditionals");
      }
      this.conditionals = conditionals;
      this.params = params;
    }
    get type() {
      return name16;
    }
    get isRelationalNode() {
      return true;
    }
    /**
     * Compile a node into a JavaScript function.
     * This basically pre-calculates as much as possible and only leaves open
     * calculations which depend on a dynamic scope with variables.
     * @param {Object} math     Math.js namespace with functions and constants.
     * @param {Object} argNames An object with argument names as key and `true`
     *                          as value. Used in the SymbolNode to optimize
     *                          for arguments from user assigned functions
     *                          (see FunctionAssignmentNode) or special symbols
     *                          like `end` (see IndexNode).
     * @return {function} Returns a function which can be called like:
     *                        evalNode(scope: Object, args: Object, context: *)
     */
    _compile(math2, argNames) {
      var self = this;
      var compiled = this.params.map((p) => p._compile(math2, argNames));
      return function evalRelationalNode(scope, args, context) {
        var evalLhs;
        var evalRhs = compiled[0](scope, args, context);
        for (var i = 0; i < self.conditionals.length; i++) {
          evalLhs = evalRhs;
          evalRhs = compiled[i + 1](scope, args, context);
          var condFn = getSafeProperty(math2, self.conditionals[i]);
          if (!condFn(evalLhs, evalRhs)) {
            return false;
          }
        }
        return true;
      };
    }
    /**
     * Execute a callback for each of the child nodes of this node
     * @param {function(child: Node, path: string, parent: Node)} callback
     */
    forEach(callback) {
      this.params.forEach((n, i) => callback(n, "params[" + i + "]", this), this);
    }
    /**
     * Create a new RelationalNode whose children are the results of calling
     * the provided callback function for each child of the original node.
     * @param {function(child: Node, path: string, parent: Node): Node} callback
     * @returns {RelationalNode} Returns a transformed copy of the node
     */
    map(callback) {
      return new RelationalNode(this.conditionals.slice(), this.params.map((n, i) => this._ifNode(callback(n, "params[" + i + "]", this)), this));
    }
    /**
     * Create a clone of this node, a shallow copy
     * @return {RelationalNode}
     */
    clone() {
      return new RelationalNode(this.conditionals, this.params);
    }
    /**
     * Get string representation.
     * @param {Object} options
     * @return {string} str
     */
    _toString(options) {
      var parenthesis = options && options.parenthesis ? options.parenthesis : "keep";
      var precedence = getPrecedence(this, parenthesis, options && options.implicit);
      var paramStrings = this.params.map(function(p, index) {
        var paramPrecedence = getPrecedence(p, parenthesis, options && options.implicit);
        return parenthesis === "all" || paramPrecedence !== null && paramPrecedence <= precedence ? "(" + p.toString(options) + ")" : p.toString(options);
      });
      var ret = paramStrings[0];
      for (var i = 0; i < this.conditionals.length; i++) {
        ret += " " + operatorMap[this.conditionals[i]];
        ret += " " + paramStrings[i + 1];
      }
      return ret;
    }
    /**
     * Get a JSON representation of the node
     * @returns {Object}
     */
    toJSON() {
      return {
        mathjs: name16,
        conditionals: this.conditionals,
        params: this.params
      };
    }
    /**
     * Instantiate a RelationalNode from its JSON representation
     * @param {Object} json
     *     An object structured like
     *     `{"mathjs": "RelationalNode", "conditionals": ..., "params": ...}`,
     *     where mathjs is optional
     * @returns {RelationalNode}
     */
    static fromJSON(json) {
      return new RelationalNode(json.conditionals, json.params);
    }
    /**
     * Get HTML representation
     * @param {Object} options
     * @return {string} str
     */
    _toHTML(options) {
      var parenthesis = options && options.parenthesis ? options.parenthesis : "keep";
      var precedence = getPrecedence(this, parenthesis, options && options.implicit);
      var paramStrings = this.params.map(function(p, index) {
        var paramPrecedence = getPrecedence(p, parenthesis, options && options.implicit);
        return parenthesis === "all" || paramPrecedence !== null && paramPrecedence <= precedence ? '<span class="math-parenthesis math-round-parenthesis">(</span>' + p.toHTML(options) + '<span class="math-parenthesis math-round-parenthesis">)</span>' : p.toHTML(options);
      });
      var ret = paramStrings[0];
      for (var i = 0; i < this.conditionals.length; i++) {
        ret += '<span class="math-operator math-binary-operator math-explicit-binary-operator">' + escape(operatorMap[this.conditionals[i]]) + "</span>" + paramStrings[i + 1];
      }
      return ret;
    }
    /**
     * Get LaTeX representation
     * @param {Object} options
     * @return {string} str
     */
    _toTex(options) {
      var parenthesis = options && options.parenthesis ? options.parenthesis : "keep";
      var precedence = getPrecedence(this, parenthesis, options && options.implicit);
      var paramStrings = this.params.map(function(p, index) {
        var paramPrecedence = getPrecedence(p, parenthesis, options && options.implicit);
        return parenthesis === "all" || paramPrecedence !== null && paramPrecedence <= precedence ? "\\left(" + p.toTex(options) + "\right)" : p.toTex(options);
      });
      var ret = paramStrings[0];
      for (var i = 0; i < this.conditionals.length; i++) {
        ret += latexOperators[this.conditionals[i]] + paramStrings[i + 1];
      }
      return ret;
    }
  }
  _defineProperty(RelationalNode, "name", name16);
  return RelationalNode;
}, {
  isClass: true,
  isNode: true
});

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/expression/node/SymbolNode.js
var name17 = "SymbolNode";
var dependencies18 = ["math", "?Unit", "Node"];
var createSymbolNode = /* @__PURE__ */ factory(name17, dependencies18, (_ref) => {
  var {
    math: math2,
    Unit,
    Node
  } = _ref;
  function isValuelessUnit(name25) {
    return Unit ? Unit.isValuelessUnit(name25) : false;
  }
  class SymbolNode extends Node {
    /**
     * @constructor SymbolNode
     * @extends {Node}
     * A symbol node can hold and resolve a symbol
     * @param {string} name
     * @extends {Node}
     */
    constructor(name25) {
      super();
      if (typeof name25 !== "string") {
        throw new TypeError('String expected for parameter "name"');
      }
      this.name = name25;
    }
    get type() {
      return "SymbolNode";
    }
    get isSymbolNode() {
      return true;
    }
    /**
     * Compile a node into a JavaScript function.
     * This basically pre-calculates as much as possible and only leaves open
     * calculations which depend on a dynamic scope with variables.
     * @param {Object} math     Math.js namespace with functions and constants.
     * @param {Object} argNames An object with argument names as key and `true`
     *                          as value. Used in the SymbolNode to optimize
     *                          for arguments from user assigned functions
     *                          (see FunctionAssignmentNode) or special symbols
     *                          like `end` (see IndexNode).
     * @return {function} Returns a function which can be called like:
     *                        evalNode(scope: Object, args: Object, context: *)
     */
    _compile(math3, argNames) {
      var name25 = this.name;
      if (argNames[name25] === true) {
        return function(scope, args, context) {
          return getSafeProperty(args, name25);
        };
      } else if (name25 in math3) {
        return function(scope, args, context) {
          return scope.has(name25) ? scope.get(name25) : getSafeProperty(math3, name25);
        };
      } else {
        var isUnit2 = isValuelessUnit(name25);
        return function(scope, args, context) {
          return scope.has(name25) ? scope.get(name25) : isUnit2 ? new Unit(null, name25) : SymbolNode.onUndefinedSymbol(name25);
        };
      }
    }
    /**
     * Execute a callback for each of the child nodes of this node
     * @param {function(child: Node, path: string, parent: Node)} callback
     */
    forEach(callback) {
    }
    /**
     * Create a new SymbolNode with children produced by the given callback.
     * Trivial since a SymbolNode has no children
     * @param {function(child: Node, path: string, parent: Node) : Node} callback
     * @returns {SymbolNode} Returns a clone of the node
     */
    map(callback) {
      return this.clone();
    }
    /**
     * Throws an error 'Undefined symbol {name}'
     * @param {string} name
     */
    static onUndefinedSymbol(name25) {
      throw new Error("Undefined symbol " + name25);
    }
    /**
     * Create a clone of this node, a shallow copy
     * @return {SymbolNode}
     */
    clone() {
      return new SymbolNode(this.name);
    }
    /**
     * Get string representation
     * @param {Object} options
     * @return {string} str
     * @override
     */
    _toString(options) {
      return this.name;
    }
    /**
     * Get HTML representation
     * @param {Object} options
     * @return {string} str
     * @override
     */
    _toHTML(options) {
      var name25 = escape(this.name);
      if (name25 === "true" || name25 === "false") {
        return '<span class="math-symbol math-boolean">' + name25 + "</span>";
      } else if (name25 === "i") {
        return '<span class="math-symbol math-imaginary-symbol">' + name25 + "</span>";
      } else if (name25 === "Infinity") {
        return '<span class="math-symbol math-infinity-symbol">' + name25 + "</span>";
      } else if (name25 === "NaN") {
        return '<span class="math-symbol math-nan-symbol">' + name25 + "</span>";
      } else if (name25 === "null") {
        return '<span class="math-symbol math-null-symbol">' + name25 + "</span>";
      } else if (name25 === "undefined") {
        return '<span class="math-symbol math-undefined-symbol">' + name25 + "</span>";
      }
      return '<span class="math-symbol">' + name25 + "</span>";
    }
    /**
     * Get a JSON representation of the node
     * @returns {Object}
     */
    toJSON() {
      return {
        mathjs: "SymbolNode",
        name: this.name
      };
    }
    /**
     * Instantiate a SymbolNode from its JSON representation
     * @param {Object} json  An object structured like
     *                       `{"mathjs": "SymbolNode", name: "x"}`,
     *                       where mathjs is optional
     * @returns {SymbolNode}
     */
    static fromJSON(json) {
      return new SymbolNode(json.name);
    }
    /**
     * Get LaTeX representation
     * @param {Object} options
     * @return {string} str
     * @override
     */
    _toTex(options) {
      var isUnit2 = false;
      if (typeof math2[this.name] === "undefined" && isValuelessUnit(this.name)) {
        isUnit2 = true;
      }
      var symbol = toSymbol(this.name, isUnit2);
      if (symbol[0] === "\\") {
        return symbol;
      }
      return " " + symbol;
    }
  }
  return SymbolNode;
}, {
  isClass: true,
  isNode: true
});

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/expression/node/FunctionNode.js
var name18 = "FunctionNode";
var dependencies19 = ["math", "Node", "SymbolNode"];
var createFunctionNode = /* @__PURE__ */ factory(name18, dependencies19, (_ref) => {
  var _FunctionNode;
  var {
    math: math2,
    Node,
    SymbolNode
  } = _ref;
  var strin = (entity) => format3(entity, {
    truncate: 78
  });
  function expandTemplate(template, node, options) {
    var latex = "";
    var regex = /\$(?:\{([a-z_][a-z_0-9]*)(?:\[([0-9]+)\])?\}|\$)/gi;
    var inputPos = 0;
    var match;
    while ((match = regex.exec(template)) !== null) {
      latex += template.substring(inputPos, match.index);
      inputPos = match.index;
      if (match[0] === "$$") {
        latex += "$";
        inputPos++;
      } else {
        inputPos += match[0].length;
        var property = node[match[1]];
        if (!property) {
          throw new ReferenceError("Template: Property " + match[1] + " does not exist.");
        }
        if (match[2] === void 0) {
          switch (typeof property) {
            case "string":
              latex += property;
              break;
            case "object":
              if (isNode(property)) {
                latex += property.toTex(options);
              } else if (Array.isArray(property)) {
                latex += property.map(function(arg, index) {
                  if (isNode(arg)) {
                    return arg.toTex(options);
                  }
                  throw new TypeError("Template: " + match[1] + "[" + index + "] is not a Node.");
                }).join(",");
              } else {
                throw new TypeError("Template: " + match[1] + " has to be a Node, String or array of Nodes");
              }
              break;
            default:
              throw new TypeError("Template: " + match[1] + " has to be a Node, String or array of Nodes");
          }
        } else {
          if (isNode(property[match[2]] && property[match[2]])) {
            latex += property[match[2]].toTex(options);
          } else {
            throw new TypeError("Template: " + match[1] + "[" + match[2] + "] is not a Node.");
          }
        }
      }
    }
    latex += template.slice(inputPos);
    return latex;
  }
  class FunctionNode extends Node {
    /**
     * @constructor FunctionNode
     * @extends {./Node}
     * invoke a list with arguments on a node
     * @param {./Node | string} fn
     *     Item resolving to a function on which to invoke
     *     the arguments, typically a SymbolNode or AccessorNode
     * @param {./Node[]} args
     */
    constructor(fn, args, optional3) {
      super();
      if (typeof fn === "string") {
        fn = new SymbolNode(fn);
      }
      if (!isNode(fn)) throw new TypeError('Node expected as parameter "fn"');
      if (!Array.isArray(args) || !args.every(isNode)) {
        throw new TypeError('Array containing Nodes expected for parameter "args"');
      }
      var optionalType = typeof optional3;
      if (!(optionalType === "undefined" || optionalType === "boolean")) {
        throw new TypeError("optional flag, if specified, must be boolean");
      }
      this.fn = fn;
      this.args = args || [];
      this.optional = !!optional3;
    }
    // readonly property name
    get name() {
      return this.fn.name || "";
    }
    get type() {
      return name18;
    }
    get isFunctionNode() {
      return true;
    }
    /**
     * Compile a node into a JavaScript function.
     * This basically pre-calculates as much as possible and only leaves open
     * calculations which depend on a dynamic scope with variables.
     * @param {Object} math     Math.js namespace with functions and constants.
     * @param {Object} argNames An object with argument names as key and `true`
     *                          as value. Used in the SymbolNode to optimize
     *                          for arguments from user assigned functions
     *                          (see FunctionAssignmentNode) or special symbols
     *                          like `end` (see IndexNode).
     * @return {function} Returns a function which can be called like:
     *                        evalNode(scope: Object, args: Object, context: *)
     */
    _compile(math3, argNames) {
      var evalArgs = this.args.map((arg) => arg._compile(math3, argNames));
      var fromOptionalChaining = this.optional || isAccessorNode(this.fn) && this.fn.optionalChaining;
      if (isSymbolNode(this.fn)) {
        var _name = this.fn.name;
        if (!argNames[_name]) {
          var fn = _name in math3 ? getSafeProperty(math3, _name) : void 0;
          var isRaw = typeof fn === "function" && fn.rawArgs === true;
          var resolveFn = (scope) => {
            var value;
            if (scope.has(_name)) {
              value = scope.get(_name);
            } else if (_name in math3) {
              value = getSafeProperty(math3, _name);
            } else if (fromOptionalChaining) value = void 0;
            else return FunctionNode.onUndefinedFunction(_name);
            if (typeof value === "function" || fromOptionalChaining && value === void 0) {
              return value;
            }
            throw new TypeError("'".concat(_name, "' is not a function; its value is:\n  ").concat(strin(value)));
          };
          if (isRaw) {
            var rawArgs = this.args;
            return function evalFunctionNode(scope, args, context) {
              var fn2 = resolveFn(scope);
              if (fn2.rawArgs === true) {
                return fn2(rawArgs, math3, createSubScope(scope, args));
              } else {
                var values = evalArgs.map((evalArg) => evalArg(scope, args, context));
                return fn2(...values);
              }
            };
          } else {
            switch (evalArgs.length) {
              case 0:
                return function evalFunctionNode(scope, args, context) {
                  var fn2 = resolveFn(scope);
                  if (fromOptionalChaining && fn2 === void 0) return void 0;
                  return fn2();
                };
              case 1:
                return function evalFunctionNode(scope, args, context) {
                  var fn2 = resolveFn(scope);
                  if (fromOptionalChaining && fn2 === void 0) return void 0;
                  var evalArg0 = evalArgs[0];
                  return fn2(evalArg0(scope, args, context));
                };
              case 2:
                return function evalFunctionNode(scope, args, context) {
                  var fn2 = resolveFn(scope);
                  if (fromOptionalChaining && fn2 === void 0) return void 0;
                  var evalArg0 = evalArgs[0];
                  var evalArg1 = evalArgs[1];
                  return fn2(evalArg0(scope, args, context), evalArg1(scope, args, context));
                };
              default:
                return function evalFunctionNode(scope, args, context) {
                  var fn2 = resolveFn(scope);
                  if (fromOptionalChaining && fn2 === void 0) return void 0;
                  var values = evalArgs.map((evalArg) => evalArg(scope, args, context));
                  return fn2(...values);
                };
            }
          }
        } else {
          var _rawArgs = this.args;
          return function evalFunctionNode(scope, args, context) {
            var fn2 = getSafeProperty(args, _name);
            if (fromOptionalChaining && fn2 === void 0) return void 0;
            if (typeof fn2 !== "function") {
              throw new TypeError("Argument '".concat(_name, "' was not a function; received: ").concat(strin(fn2)));
            }
            if (fn2.rawArgs) {
              return fn2(_rawArgs, math3, createSubScope(scope, args));
            } else {
              var values = evalArgs.map((evalArg) => evalArg(scope, args, context));
              return fn2.apply(fn2, values);
            }
          };
        }
      } else if (isAccessorNode(this.fn) && isIndexNode(this.fn.index) && this.fn.index.isObjectProperty()) {
        var evalObject = this.fn.object._compile(math3, argNames);
        var prop = this.fn.index.getObjectProperty();
        var _rawArgs2 = this.args;
        return function evalFunctionNode(scope, args, context) {
          var object2 = evalObject(scope, args, context);
          if (fromOptionalChaining && (object2 == null || object2[prop] === void 0)) {
            return void 0;
          }
          var fn2 = getSafeMethod(object2, prop);
          if (fn2 !== null && fn2 !== void 0 && fn2.rawArgs) {
            return fn2(_rawArgs2, math3, createSubScope(scope, args));
          } else {
            var values = evalArgs.map((evalArg) => evalArg(scope, args, context));
            return fn2.apply(object2, values);
          }
        };
      } else {
        var fnExpr = this.fn.toString();
        var evalFn = this.fn._compile(math3, argNames);
        var _rawArgs3 = this.args;
        return function evalFunctionNode(scope, args, context) {
          var fn2 = evalFn(scope, args, context);
          if (fromOptionalChaining && fn2 === void 0) return void 0;
          if (typeof fn2 !== "function") {
            throw new TypeError("Expression '".concat(fnExpr, "' did not evaluate to a function; value is:") + "\n  ".concat(strin(fn2)));
          }
          if (fn2.rawArgs) {
            return fn2(_rawArgs3, math3, createSubScope(scope, args));
          } else {
            var values = evalArgs.map((evalArg) => evalArg(scope, args, context));
            return fn2.apply(fn2, values);
          }
        };
      }
    }
    /**
     * Execute a callback for each of the child nodes of this node
     * @param {function(child: Node, path: string, parent: Node)} callback
     */
    forEach(callback) {
      callback(this.fn, "fn", this);
      for (var i = 0; i < this.args.length; i++) {
        callback(this.args[i], "args[" + i + "]", this);
      }
    }
    /**
     * Create a new FunctionNode whose children are the results of calling
     * the provided callback function for each child of the original node.
     * @param {function(child: Node, path: string, parent: Node): Node} callback
     * @returns {FunctionNode} Returns a transformed copy of the node
     */
    map(callback) {
      var fn = this._ifNode(callback(this.fn, "fn", this));
      var args = [];
      for (var i = 0; i < this.args.length; i++) {
        args[i] = this._ifNode(callback(this.args[i], "args[" + i + "]", this));
      }
      return new FunctionNode(fn, args);
    }
    /**
     * Create a clone of this node, a shallow copy
     * @return {FunctionNode}
     */
    clone() {
      return new FunctionNode(this.fn, this.args.slice(0));
    }
    /**
     * Throws an error 'Undefined function {name}'
     * @param {string} name
     */
    /**
     * Get string representation. (wrapper function)
     * This overrides parts of Node's toString function.
     * If callback is an object containing callbacks, it
     * calls the correct callback for the current node,
     * otherwise it falls back to calling Node's toString
     * function.
     *
     * @param {Object} options
     * @return {string} str
     * @override
     */
    toString(options) {
      var customString;
      var name25 = this.fn.toString(options);
      if (options && typeof options.handler === "object" && hasOwnProperty(options.handler, name25)) {
        customString = options.handler[name25](this, options);
      }
      if (typeof customString !== "undefined") {
        return customString;
      }
      return super.toString(options);
    }
    /**
     * Get string representation
     * @param {Object} options
     * @return {string} str
     */
    _toString(options) {
      var args = this.args.map(function(arg) {
        return arg.toString(options);
      });
      var fn = isFunctionAssignmentNode(this.fn) ? "(" + this.fn.toString(options) + ")" : this.fn.toString(options);
      return fn + "(" + args.join(", ") + ")";
    }
    /**
     * Get a JSON representation of the node
     * @returns {Object}
     */
    toJSON() {
      return {
        mathjs: name18,
        fn: this.fn,
        args: this.args
      };
    }
    /**
     * Instantiate an AssignmentNode from its JSON representation
     * @param {Object} json  An object structured like
     *                       `{"mathjs": "FunctionNode", fn: ..., args: ...}`,
     *                       where mathjs is optional
     * @returns {FunctionNode}
     */
    /**
     * Get HTML representation
     * @param {Object} options
     * @return {string} str
     */
    _toHTML(options) {
      var args = this.args.map(function(arg) {
        return arg.toHTML(options);
      });
      return '<span class="math-function">' + escape(this.fn) + '</span><span class="math-paranthesis math-round-parenthesis">(</span>' + args.join('<span class="math-separator">,</span>') + '<span class="math-paranthesis math-round-parenthesis">)</span>';
    }
    /**
     * Get LaTeX representation. (wrapper function)
     * This overrides parts of Node's toTex function.
     * If callback is an object containing callbacks, it
     * calls the correct callback for the current node,
     * otherwise it falls back to calling Node's toTex
     * function.
     *
     * @param {Object} options
     * @return {string}
     */
    toTex(options) {
      var customTex;
      if (options && typeof options.handler === "object" && hasOwnProperty(options.handler, this.name)) {
        customTex = options.handler[this.name](this, options);
      }
      if (typeof customTex !== "undefined") {
        return customTex;
      }
      return super.toTex(options);
    }
    /**
     * Get LaTeX representation
     * @param {Object} options
     * @return {string} str
     */
    _toTex(options) {
      var args = this.args.map(function(arg) {
        return arg.toTex(options);
      });
      var latexConverter;
      if (latexFunctions[this.name]) {
        latexConverter = latexFunctions[this.name];
      }
      if (math2[this.name] && (typeof math2[this.name].toTex === "function" || typeof math2[this.name].toTex === "object" || typeof math2[this.name].toTex === "string")) {
        latexConverter = math2[this.name].toTex;
      }
      var customToTex;
      switch (typeof latexConverter) {
        case "function":
          customToTex = latexConverter(this, options);
          break;
        case "string":
          customToTex = expandTemplate(latexConverter, this, options);
          break;
        case "object":
          switch (typeof latexConverter[args.length]) {
            case "function":
              customToTex = latexConverter[args.length](this, options);
              break;
            case "string":
              customToTex = expandTemplate(latexConverter[args.length], this, options);
              break;
          }
      }
      if (typeof customToTex !== "undefined") {
        return customToTex;
      }
      return expandTemplate(defaultTemplate, this, options);
    }
    /**
     * Get identifier.
     * @return {string}
     */
    getIdentifier() {
      return this.type + ":" + this.name;
    }
  }
  _FunctionNode = FunctionNode;
  _defineProperty(FunctionNode, "name", name18);
  _defineProperty(FunctionNode, "onUndefinedFunction", function(name25) {
    throw new Error("Undefined function " + name25);
  });
  _defineProperty(FunctionNode, "fromJSON", function(json) {
    return new _FunctionNode(json.fn, json.args);
  });
  return FunctionNode;
}, {
  isClass: true,
  isNode: true
});

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/expression/parse.js
var name19 = "parse";
var dependencies20 = ["typed", "numeric", "config", "AccessorNode", "ArrayNode", "AssignmentNode", "BlockNode", "ConditionalNode", "ConstantNode", "FunctionAssignmentNode", "FunctionNode", "IndexNode", "ObjectNode", "OperatorNode", "ParenthesisNode", "RangeNode", "RelationalNode", "SymbolNode"];
var createParse = /* @__PURE__ */ factory(name19, dependencies20, (_ref) => {
  var {
    typed,
    numeric: numeric2,
    config: config2,
    AccessorNode,
    ArrayNode,
    AssignmentNode,
    BlockNode,
    ConditionalNode,
    ConstantNode,
    FunctionAssignmentNode,
    FunctionNode,
    IndexNode,
    ObjectNode,
    OperatorNode,
    ParenthesisNode,
    RangeNode,
    RelationalNode,
    SymbolNode
  } = _ref;
  var parse2 = typed(name19, {
    string: function string3(expression) {
      return parseStart(expression, {});
    },
    "Array | Matrix": function Array__Matrix(expressions) {
      return parseMultiple(expressions, {});
    },
    "string, Object": function string_Object(expression, options) {
      var extraNodes = options.nodes !== void 0 ? options.nodes : {};
      return parseStart(expression, extraNodes);
    },
    "Array | Matrix, Object": parseMultiple
  });
  function parseMultiple(expressions) {
    var options = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
    var extraNodes = options.nodes !== void 0 ? options.nodes : {};
    return deepMap2(expressions, function(elem) {
      if (typeof elem !== "string") throw new TypeError("String expected");
      return parseStart(elem, extraNodes);
    });
  }
  var TOKENTYPE = {
    NULL: 0,
    DELIMITER: 1,
    NUMBER: 2,
    SYMBOL: 3,
    UNKNOWN: 4
  };
  var DELIMITERS = {
    ",": true,
    "(": true,
    ")": true,
    "[": true,
    "]": true,
    "{": true,
    "}": true,
    '"': true,
    "'": true,
    ";": true,
    "+": true,
    "-": true,
    "*": true,
    ".*": true,
    "/": true,
    "./": true,
    "%": true,
    "^": true,
    ".^": true,
    "~": true,
    "!": true,
    "&": true,
    "|": true,
    "^|": true,
    "=": true,
    ":": true,
    "?": true,
    "?.": true,
    "??": true,
    "==": true,
    "!=": true,
    "<": true,
    ">": true,
    "<=": true,
    ">=": true,
    "<<": true,
    ">>": true,
    ">>>": true
  };
  var NAMED_DELIMITERS = {
    mod: true,
    to: true,
    in: true,
    and: true,
    xor: true,
    or: true,
    not: true
  };
  var CONSTANTS = {
    true: true,
    false: false,
    null: null,
    undefined: void 0
  };
  var NUMERIC_CONSTANTS = ["NaN", "Infinity"];
  var ESCAPE_CHARACTERS = {
    '"': '"',
    "'": "'",
    "\\": "\\",
    "/": "/",
    b: "\b",
    f: "\f",
    n: "\n",
    r: "\r",
    t: "	"
    // note that \u is handled separately in parseStringToken()
  };
  function initialState() {
    return {
      extraNodes: {},
      // current extra nodes, must be careful not to mutate
      expression: "",
      // current expression
      comment: "",
      // last parsed comment
      index: 0,
      // current index in expr
      token: "",
      // current token
      tokenType: TOKENTYPE.NULL,
      // type of the token
      nestingLevel: 0,
      // level of nesting inside parameters, used to ignore newline characters
      conditionalLevel: null
      // when a conditional is being parsed, the level of the conditional is stored here
    };
  }
  function currentString(state, length) {
    return state.expression.substr(state.index, length);
  }
  function currentCharacter(state) {
    return currentString(state, 1);
  }
  function next(state) {
    state.index++;
  }
  function prevCharacter(state) {
    return state.expression.charAt(state.index - 1);
  }
  function nextCharacter(state) {
    return state.expression.charAt(state.index + 1);
  }
  function getToken(state) {
    state.tokenType = TOKENTYPE.NULL;
    state.token = "";
    state.comment = "";
    while (true) {
      if (currentCharacter(state) === "#") {
        while (currentCharacter(state) !== "\n" && currentCharacter(state) !== "") {
          state.comment += currentCharacter(state);
          next(state);
        }
      }
      if (parse2.isWhitespace(currentCharacter(state), state.nestingLevel)) {
        next(state);
      } else {
        break;
      }
    }
    if (currentCharacter(state) === "") {
      state.tokenType = TOKENTYPE.DELIMITER;
      return;
    }
    if (currentCharacter(state) === "\n" && !state.nestingLevel) {
      state.tokenType = TOKENTYPE.DELIMITER;
      state.token = currentCharacter(state);
      next(state);
      return;
    }
    var c1 = currentCharacter(state);
    var c2 = currentString(state, 2);
    var c3 = currentString(state, 3);
    if (c3.length === 3 && DELIMITERS[c3]) {
      state.tokenType = TOKENTYPE.DELIMITER;
      state.token = c3;
      next(state);
      next(state);
      next(state);
      return;
    }
    if (c2.length === 2 && DELIMITERS[c2] && (c2 !== "?." || !parse2.isDigit(state.expression.charAt(state.index + 2)))) {
      state.tokenType = TOKENTYPE.DELIMITER;
      state.token = c2;
      next(state);
      next(state);
      return;
    }
    if (DELIMITERS[c1]) {
      state.tokenType = TOKENTYPE.DELIMITER;
      state.token = c1;
      next(state);
      return;
    }
    if (parse2.isDigitDot(c1)) {
      state.tokenType = TOKENTYPE.NUMBER;
      var _c = currentString(state, 2);
      if (_c === "0b" || _c === "0o" || _c === "0x") {
        state.token += currentCharacter(state);
        next(state);
        state.token += currentCharacter(state);
        next(state);
        while (parse2.isAlpha(currentCharacter(state), prevCharacter(state), nextCharacter(state)) || parse2.isDigit(currentCharacter(state))) {
          state.token += currentCharacter(state);
          next(state);
        }
        if (currentCharacter(state) === ".") {
          state.token += ".";
          next(state);
          while (parse2.isAlpha(currentCharacter(state), prevCharacter(state), nextCharacter(state)) || parse2.isDigit(currentCharacter(state))) {
            state.token += currentCharacter(state);
            next(state);
          }
        } else if (currentCharacter(state) === "i") {
          state.token += "i";
          next(state);
          while (parse2.isDigit(currentCharacter(state))) {
            state.token += currentCharacter(state);
            next(state);
          }
        }
        return;
      }
      if (currentCharacter(state) === ".") {
        state.token += currentCharacter(state);
        next(state);
        if (!parse2.isDigit(currentCharacter(state))) {
          state.tokenType = TOKENTYPE.DELIMITER;
          return;
        }
      } else {
        while (parse2.isDigit(currentCharacter(state))) {
          state.token += currentCharacter(state);
          next(state);
        }
        if (parse2.isDecimalMark(currentCharacter(state), nextCharacter(state))) {
          state.token += currentCharacter(state);
          next(state);
        }
      }
      while (parse2.isDigit(currentCharacter(state))) {
        state.token += currentCharacter(state);
        next(state);
      }
      if (currentCharacter(state) === "E" || currentCharacter(state) === "e") {
        if (parse2.isDigit(nextCharacter(state)) || nextCharacter(state) === "-" || nextCharacter(state) === "+") {
          state.token += currentCharacter(state);
          next(state);
          if (currentCharacter(state) === "+" || currentCharacter(state) === "-") {
            state.token += currentCharacter(state);
            next(state);
          }
          if (!parse2.isDigit(currentCharacter(state))) {
            throw createSyntaxError(state, 'Digit expected, got "' + currentCharacter(state) + '"');
          }
          while (parse2.isDigit(currentCharacter(state))) {
            state.token += currentCharacter(state);
            next(state);
          }
          if (parse2.isDecimalMark(currentCharacter(state), nextCharacter(state))) {
            throw createSyntaxError(state, 'Digit expected, got "' + currentCharacter(state) + '"');
          }
        } else if (parse2.isDecimalMark(nextCharacter(state), state.expression.charAt(state.index + 2))) {
          next(state);
          throw createSyntaxError(state, 'Digit expected, got "' + currentCharacter(state) + '"');
        }
      }
      return;
    }
    if (parse2.isAlpha(currentCharacter(state), prevCharacter(state), nextCharacter(state))) {
      while (parse2.isAlpha(currentCharacter(state), prevCharacter(state), nextCharacter(state)) || parse2.isDigit(currentCharacter(state))) {
        state.token += currentCharacter(state);
        next(state);
      }
      if (hasOwnProperty(NAMED_DELIMITERS, state.token)) {
        state.tokenType = TOKENTYPE.DELIMITER;
      } else {
        state.tokenType = TOKENTYPE.SYMBOL;
      }
      return;
    }
    state.tokenType = TOKENTYPE.UNKNOWN;
    while (currentCharacter(state) !== "") {
      state.token += currentCharacter(state);
      next(state);
    }
    throw createSyntaxError(state, 'Syntax error in part "' + state.token + '"');
  }
  function getTokenSkipNewline(state) {
    do {
      getToken(state);
    } while (state.token === "\n");
  }
  function openParams(state) {
    state.nestingLevel++;
  }
  function closeParams(state) {
    state.nestingLevel--;
  }
  parse2.isAlpha = function isAlpha(c, cPrev, cNext) {
    return parse2.isValidLatinOrGreek(c) || parse2.isValidMathSymbol(c, cNext) || parse2.isValidMathSymbol(cPrev, c);
  };
  parse2.isValidLatinOrGreek = function isValidLatinOrGreek(c) {
    return /^[a-zA-Z_$\u00C0-\u02AF\u0370-\u03FF\u2100-\u214F]$/.test(c);
  };
  parse2.isValidMathSymbol = function isValidMathSymbol(high, low) {
    return /^[\uD835]$/.test(high) && /^[\uDC00-\uDFFF]$/.test(low) && /^[^\uDC55\uDC9D\uDCA0\uDCA1\uDCA3\uDCA4\uDCA7\uDCA8\uDCAD\uDCBA\uDCBC\uDCC4\uDD06\uDD0B\uDD0C\uDD15\uDD1D\uDD3A\uDD3F\uDD45\uDD47-\uDD49\uDD51\uDEA6\uDEA7\uDFCC\uDFCD]$/.test(low);
  };
  parse2.isWhitespace = function isWhitespace(c, nestingLevel) {
    return c === " " || c === "	" || c === "\xA0" || c === "\n" && nestingLevel > 0;
  };
  parse2.isDecimalMark = function isDecimalMark(c, cNext) {
    return c === "." && cNext !== "/" && cNext !== "*" && cNext !== "^";
  };
  parse2.isDigitDot = function isDigitDot(c) {
    return c >= "0" && c <= "9" || c === ".";
  };
  parse2.isDigit = function isDigit(c) {
    return c >= "0" && c <= "9";
  };
  function parseStart(expression, extraNodes) {
    var state = initialState();
    _extends(state, {
      expression,
      extraNodes
    });
    getToken(state);
    var node = parseBlock(state);
    if (state.token !== "") {
      if (state.tokenType === TOKENTYPE.DELIMITER) {
        throw createError(state, "Unexpected operator " + state.token);
      } else {
        throw createSyntaxError(state, 'Unexpected part "' + state.token + '"');
      }
    }
    return node;
  }
  function parseBlock(state) {
    var node;
    var blocks = [];
    var visible;
    if (state.token !== "" && state.token !== "\n" && state.token !== ";") {
      node = parseAssignment(state);
      if (state.comment) {
        node.comment = state.comment;
      }
    }
    while (state.token === "\n" || state.token === ";") {
      if (blocks.length === 0 && node) {
        visible = state.token !== ";";
        blocks.push({
          node,
          visible
        });
      }
      getToken(state);
      if (state.token !== "\n" && state.token !== ";" && state.token !== "") {
        node = parseAssignment(state);
        if (state.comment) {
          node.comment = state.comment;
        }
        visible = state.token !== ";";
        blocks.push({
          node,
          visible
        });
      }
    }
    if (blocks.length > 0) {
      return new BlockNode(blocks);
    } else {
      if (!node) {
        node = new ConstantNode(void 0);
        if (state.comment) {
          node.comment = state.comment;
        }
      }
      return node;
    }
  }
  function parseAssignment(state) {
    var name25, args, value, valid;
    var node = parseConditional(state);
    if (state.token === "=") {
      if (isSymbolNode(node)) {
        name25 = node.name;
        getTokenSkipNewline(state);
        value = parseAssignment(state);
        return new AssignmentNode(new SymbolNode(name25), value);
      } else if (isAccessorNode(node)) {
        if (node.optionalChaining) {
          throw createSyntaxError(state, "Cannot assign to optional chain");
        }
        getTokenSkipNewline(state);
        value = parseAssignment(state);
        return new AssignmentNode(node.object, node.index, value);
      } else if (isFunctionNode(node) && isSymbolNode(node.fn)) {
        valid = true;
        args = [];
        name25 = node.name;
        node.args.forEach(function(arg, index) {
          if (isSymbolNode(arg)) {
            args[index] = arg.name;
          } else {
            valid = false;
          }
        });
        if (valid) {
          getTokenSkipNewline(state);
          value = parseAssignment(state);
          return new FunctionAssignmentNode(name25, args, value);
        }
      }
      throw createSyntaxError(state, "Invalid left hand side of assignment operator =");
    }
    return node;
  }
  function parseConditional(state) {
    var node = parseLogicalOr(state);
    while (state.token === "?") {
      var prev = state.conditionalLevel;
      state.conditionalLevel = state.nestingLevel;
      getTokenSkipNewline(state);
      var condition = node;
      var trueExpr = parseAssignment(state);
      if (state.token !== ":") throw createSyntaxError(state, "False part of conditional expression expected");
      state.conditionalLevel = null;
      getTokenSkipNewline(state);
      var falseExpr = parseAssignment(state);
      node = new ConditionalNode(condition, trueExpr, falseExpr);
      state.conditionalLevel = prev;
    }
    return node;
  }
  function parseLogicalOr(state) {
    var node = parseLogicalXor(state);
    while (state.token === "or") {
      getTokenSkipNewline(state);
      node = new OperatorNode("or", "or", [node, parseLogicalXor(state)]);
    }
    return node;
  }
  function parseLogicalXor(state) {
    var node = parseLogicalAnd(state);
    while (state.token === "xor") {
      getTokenSkipNewline(state);
      node = new OperatorNode("xor", "xor", [node, parseLogicalAnd(state)]);
    }
    return node;
  }
  function parseLogicalAnd(state) {
    var node = parseBitwiseOr(state);
    while (state.token === "and") {
      getTokenSkipNewline(state);
      node = new OperatorNode("and", "and", [node, parseBitwiseOr(state)]);
    }
    return node;
  }
  function parseBitwiseOr(state) {
    var node = parseBitwiseXor(state);
    while (state.token === "|") {
      getTokenSkipNewline(state);
      node = new OperatorNode("|", "bitOr", [node, parseBitwiseXor(state)]);
    }
    return node;
  }
  function parseBitwiseXor(state) {
    var node = parseBitwiseAnd(state);
    while (state.token === "^|") {
      getTokenSkipNewline(state);
      node = new OperatorNode("^|", "bitXor", [node, parseBitwiseAnd(state)]);
    }
    return node;
  }
  function parseBitwiseAnd(state) {
    var node = parseRelational(state);
    while (state.token === "&") {
      getTokenSkipNewline(state);
      node = new OperatorNode("&", "bitAnd", [node, parseRelational(state)]);
    }
    return node;
  }
  function parseRelational(state) {
    var params = [parseShift(state)];
    var conditionals = [];
    var operators = {
      "==": "equal",
      "!=": "unequal",
      "<": "smaller",
      ">": "larger",
      "<=": "smallerEq",
      ">=": "largerEq"
    };
    while (hasOwnProperty(operators, state.token)) {
      var cond = {
        name: state.token,
        fn: operators[state.token]
      };
      conditionals.push(cond);
      getTokenSkipNewline(state);
      params.push(parseShift(state));
    }
    if (params.length === 1) {
      return params[0];
    } else if (params.length === 2) {
      return new OperatorNode(conditionals[0].name, conditionals[0].fn, params);
    } else {
      return new RelationalNode(conditionals.map((c) => c.fn), params);
    }
  }
  function parseShift(state) {
    var node, name25, fn, params;
    node = parseConversion(state);
    var operators = {
      "<<": "leftShift",
      ">>": "rightArithShift",
      ">>>": "rightLogShift"
    };
    while (hasOwnProperty(operators, state.token)) {
      name25 = state.token;
      fn = operators[name25];
      getTokenSkipNewline(state);
      params = [node, parseConversion(state)];
      node = new OperatorNode(name25, fn, params);
    }
    return node;
  }
  function parseConversion(state) {
    var node, name25, fn, params;
    node = parseRange(state);
    var operators = {
      to: "to",
      in: "to"
      // alias of 'to'
    };
    while (hasOwnProperty(operators, state.token)) {
      name25 = state.token;
      fn = operators[name25];
      getTokenSkipNewline(state);
      if (name25 === "in" && "])},;".includes(state.token)) {
        node = new OperatorNode("*", "multiply", [node, new SymbolNode("in")], true);
      } else {
        params = [node, parseRange(state)];
        node = new OperatorNode(name25, fn, params);
      }
    }
    return node;
  }
  function parseRange(state) {
    var node;
    var params = [];
    if (state.token === ":") {
      if (state.conditionalLevel === state.nestingLevel) {
        throw createSyntaxError(state, "The true-expression of a conditional operator may not be empty");
      } else {
        node = new ConstantNode(1);
      }
    } else {
      node = parseAddSubtract(state);
    }
    if (state.token === ":" && state.conditionalLevel !== state.nestingLevel) {
      params.push(node);
      while (state.token === ":" && params.length < 3) {
        getTokenSkipNewline(state);
        if (state.token === ")" || state.token === "]" || state.token === "," || state.token === "") {
          params.push(new SymbolNode("end"));
        } else {
          params.push(parseAddSubtract(state));
        }
      }
      if (params.length === 3) {
        node = new RangeNode(params[0], params[2], params[1]);
      } else {
        node = new RangeNode(params[0], params[1]);
      }
    }
    return node;
  }
  function parseAddSubtract(state) {
    var node, name25, fn, params;
    node = parseMultiplyDivideModulus(state);
    var operators = {
      "+": "add",
      "-": "subtract"
    };
    while (hasOwnProperty(operators, state.token)) {
      name25 = state.token;
      fn = operators[name25];
      getTokenSkipNewline(state);
      var rightNode = parseMultiplyDivideModulus(state);
      if (rightNode.isPercentage) {
        params = [node, new OperatorNode("*", "multiply", [node, rightNode])];
      } else {
        params = [node, rightNode];
      }
      node = new OperatorNode(name25, fn, params);
    }
    return node;
  }
  function parseMultiplyDivideModulus(state) {
    var node, last, name25, fn;
    node = parseImplicitMultiplication(state);
    last = node;
    var operators = {
      "*": "multiply",
      ".*": "dotMultiply",
      "/": "divide",
      "./": "dotDivide",
      "%": "mod",
      mod: "mod"
    };
    while (true) {
      if (hasOwnProperty(operators, state.token)) {
        name25 = state.token;
        fn = operators[name25];
        getTokenSkipNewline(state);
        last = parseImplicitMultiplication(state);
        node = new OperatorNode(name25, fn, [node, last]);
      } else {
        break;
      }
    }
    return node;
  }
  function parseImplicitMultiplication(state) {
    var node, last;
    node = parseRule2(state);
    last = node;
    while (true) {
      if (state.tokenType === TOKENTYPE.SYMBOL || state.token === "in" && isConstantNode(node) || state.token === "in" && isOperatorNode(node) && node.fn === "unaryMinus" && isConstantNode(node.args[0]) || state.tokenType === TOKENTYPE.NUMBER && !isConstantNode(last) && (!isOperatorNode(last) || last.op === "!") || state.token === "(") {
        last = parseRule2(state);
        node = new OperatorNode(
          "*",
          "multiply",
          [node, last],
          true
          /* implicit */
        );
      } else {
        break;
      }
    }
    return node;
  }
  function parseRule2(state) {
    var node = parseUnaryPercentage(state);
    var last = node;
    var tokenStates = [];
    while (true) {
      if (state.token === "/" && rule2Node(last)) {
        tokenStates.push(_extends({}, state));
        getTokenSkipNewline(state);
        if (state.tokenType === TOKENTYPE.NUMBER) {
          tokenStates.push(_extends({}, state));
          getTokenSkipNewline(state);
          if (state.tokenType === TOKENTYPE.SYMBOL || state.token === "(" || state.token === "in") {
            _extends(state, tokenStates.pop());
            tokenStates.pop();
            last = parseUnaryPercentage(state);
            node = new OperatorNode("/", "divide", [node, last]);
          } else {
            tokenStates.pop();
            _extends(state, tokenStates.pop());
            break;
          }
        } else {
          _extends(state, tokenStates.pop());
          break;
        }
      } else {
        break;
      }
    }
    return node;
  }
  function parseUnaryPercentage(state) {
    var node = parseUnary(state);
    if (state.token === "%") {
      var previousState = _extends({}, state);
      getTokenSkipNewline(state);
      try {
        parseUnary(state);
        _extends(state, previousState);
      } catch (_unused) {
        node = new OperatorNode("/", "divide", [node, new ConstantNode(100)], false, true);
      }
    }
    return node;
  }
  function parseUnary(state) {
    var name25, params, fn;
    var operators = {
      "-": "unaryMinus",
      "+": "unaryPlus",
      "~": "bitNot",
      not: "not"
    };
    if (hasOwnProperty(operators, state.token)) {
      fn = operators[state.token];
      name25 = state.token;
      getTokenSkipNewline(state);
      params = [parseUnary(state)];
      return new OperatorNode(name25, fn, params);
    }
    return parsePow(state);
  }
  function parsePow(state) {
    var node, name25, fn, params;
    node = parseNullishCoalescing(state);
    if (state.token === "^" || state.token === ".^") {
      name25 = state.token;
      fn = name25 === "^" ? "pow" : "dotPow";
      getTokenSkipNewline(state);
      params = [node, parseUnary(state)];
      node = new OperatorNode(name25, fn, params);
    }
    return node;
  }
  function parseNullishCoalescing(state) {
    var node = parseLeftHandOperators(state);
    while (state.token === "??") {
      getTokenSkipNewline(state);
      node = new OperatorNode("??", "nullish", [node, parseLeftHandOperators(state)]);
    }
    return node;
  }
  function parseLeftHandOperators(state) {
    var node, name25, fn, params;
    node = parseCustomNodes(state);
    var operators = {
      "!": "factorial",
      "'": "ctranspose"
    };
    while (hasOwnProperty(operators, state.token)) {
      name25 = state.token;
      fn = operators[name25];
      getToken(state);
      params = [node];
      node = new OperatorNode(name25, fn, params);
      node = parseAccessors(state, node);
    }
    return node;
  }
  function parseCustomNodes(state) {
    var params = [];
    if (state.tokenType === TOKENTYPE.SYMBOL && hasOwnProperty(state.extraNodes, state.token)) {
      var CustomNode = state.extraNodes[state.token];
      getToken(state);
      if (state.token === "(") {
        params = [];
        openParams(state);
        getToken(state);
        if (state.token !== ")") {
          params.push(parseAssignment(state));
          while (state.token === ",") {
            getToken(state);
            params.push(parseAssignment(state));
          }
        }
        if (state.token !== ")") {
          throw createSyntaxError(state, "Parenthesis ) expected");
        }
        closeParams(state);
        getToken(state);
      }
      return new CustomNode(params);
    }
    return parseSymbol(state);
  }
  function parseSymbol(state) {
    var node, name25;
    if (state.tokenType === TOKENTYPE.SYMBOL || state.tokenType === TOKENTYPE.DELIMITER && state.token in NAMED_DELIMITERS) {
      name25 = state.token;
      getToken(state);
      if (hasOwnProperty(CONSTANTS, name25)) {
        node = new ConstantNode(CONSTANTS[name25]);
      } else if (NUMERIC_CONSTANTS.includes(name25)) {
        node = new ConstantNode(numeric2(name25, "number"));
      } else {
        node = new SymbolNode(name25);
      }
      node = parseAccessors(state, node);
      return node;
    }
    return parseString(state);
  }
  function parseAccessors(state, node, types) {
    var params;
    while (true) {
      var optional3 = false;
      if (state.token === "?.") {
        optional3 = true;
        getToken(state);
      }
      var hasNextAccessor = (state.token === "(" || state.token === "[" || state.token === ".") && (!types || types.includes(state.token));
      if (!(optional3 || hasNextAccessor)) {
        break;
      }
      params = [];
      if (state.token === "(") {
        if (optional3 || isSymbolNode(node) || isAccessorNode(node)) {
          openParams(state);
          getToken(state);
          if (state.token !== ")") {
            params.push(parseAssignment(state));
            while (state.token === ",") {
              getToken(state);
              params.push(parseAssignment(state));
            }
          }
          if (state.token !== ")") {
            throw createSyntaxError(state, "Parenthesis ) expected");
          }
          closeParams(state);
          getToken(state);
          node = new FunctionNode(node, params, optional3);
        } else {
          return node;
        }
      } else if (state.token === "[") {
        openParams(state);
        getToken(state);
        if (state.token !== "]") {
          params.push(parseAssignment(state));
          while (state.token === ",") {
            getToken(state);
            params.push(parseAssignment(state));
          }
        }
        if (state.token !== "]") {
          throw createSyntaxError(state, "Parenthesis ] expected");
        }
        closeParams(state);
        getToken(state);
        node = new AccessorNode(node, new IndexNode(params), optional3);
      } else {
        if (!optional3) getToken(state);
        var isPropertyName = state.tokenType === TOKENTYPE.SYMBOL || state.tokenType === TOKENTYPE.DELIMITER && state.token in NAMED_DELIMITERS;
        if (!isPropertyName) {
          var message = "Property name expected after ";
          message += optional3 ? "optional chain" : "dot";
          throw createSyntaxError(state, message);
        }
        params.push(new ConstantNode(state.token));
        getToken(state);
        var dotNotation = true;
        node = new AccessorNode(node, new IndexNode(params, dotNotation), optional3);
      }
    }
    return node;
  }
  function parseString(state) {
    var node, str;
    if (state.token === '"' || state.token === "'") {
      str = parseStringToken(state, state.token);
      node = new ConstantNode(str);
      node = parseAccessors(state, node);
      return node;
    }
    return parseMatrix(state);
  }
  function parseStringToken(state, quote) {
    var str = "";
    while (currentCharacter(state) !== "" && currentCharacter(state) !== quote) {
      if (currentCharacter(state) === "\\") {
        next(state);
        var char = currentCharacter(state);
        var escapeChar = ESCAPE_CHARACTERS[char];
        if (escapeChar !== void 0) {
          str += escapeChar;
          state.index += 1;
        } else if (char === "u") {
          var unicode = state.expression.slice(state.index + 1, state.index + 5);
          if (/^[0-9A-Fa-f]{4}$/.test(unicode)) {
            str += String.fromCharCode(parseInt(unicode, 16));
            state.index += 5;
          } else {
            throw createSyntaxError(state, "Invalid unicode character \\u".concat(unicode));
          }
        } else {
          throw createSyntaxError(state, "Bad escape character \\".concat(char));
        }
      } else {
        str += currentCharacter(state);
        next(state);
      }
    }
    getToken(state);
    if (state.token !== quote) {
      throw createSyntaxError(state, "End of string ".concat(quote, " expected"));
    }
    getToken(state);
    return str;
  }
  function parseMatrix(state) {
    var array2, params, rows, cols;
    if (state.token === "[") {
      openParams(state);
      getToken(state);
      if (state.token !== "]") {
        var row = parseRow(state);
        if (state.token === ";") {
          rows = 1;
          params = [row];
          while (state.token === ";") {
            getToken(state);
            if (state.token !== "]") {
              params[rows] = parseRow(state);
              rows++;
            }
          }
          if (state.token !== "]") {
            throw createSyntaxError(state, "End of matrix ] expected");
          }
          closeParams(state);
          getToken(state);
          cols = params[0].items.length;
          for (var r = 1; r < rows; r++) {
            if (params[r].items.length !== cols) {
              throw createError(state, "Column dimensions mismatch (" + params[r].items.length + " !== " + cols + ")");
            }
          }
          array2 = new ArrayNode(params);
        } else {
          if (state.token !== "]") {
            throw createSyntaxError(state, "End of matrix ] expected");
          }
          closeParams(state);
          getToken(state);
          array2 = row;
        }
      } else {
        closeParams(state);
        getToken(state);
        array2 = new ArrayNode([]);
      }
      return parseAccessors(state, array2);
    }
    return parseObject(state);
  }
  function parseRow(state) {
    var params = [parseAssignment(state)];
    var len = 1;
    while (state.token === ",") {
      getToken(state);
      if (state.token !== "]" && state.token !== ";") {
        params[len] = parseAssignment(state);
        len++;
      }
    }
    return new ArrayNode(params);
  }
  function parseObject(state) {
    if (state.token === "{") {
      openParams(state);
      var key;
      var properties2 = {};
      do {
        getToken(state);
        if (state.token !== "}") {
          if (state.token === '"' || state.token === "'") {
            key = parseStringToken(state, state.token);
          } else if (state.tokenType === TOKENTYPE.SYMBOL || state.tokenType === TOKENTYPE.DELIMITER && state.token in NAMED_DELIMITERS) {
            key = state.token;
            getToken(state);
          } else {
            throw createSyntaxError(state, "Symbol or string expected as object key");
          }
          if (state.token !== ":") {
            throw createSyntaxError(state, "Colon : expected after object key");
          }
          getToken(state);
          properties2[key] = parseAssignment(state);
        }
      } while (state.token === ",");
      if (state.token !== "}") {
        throw createSyntaxError(state, "Comma , or bracket } expected after object value");
      }
      closeParams(state);
      getToken(state);
      var node = new ObjectNode(properties2);
      node = parseAccessors(state, node);
      return node;
    }
    return parseNumber(state);
  }
  function parseNumber(state) {
    var numberStr;
    if (state.tokenType === TOKENTYPE.NUMBER) {
      numberStr = state.token;
      getToken(state);
      var numericType = safeNumberType(numberStr, config2);
      var value = numeric2(numberStr, numericType);
      return new ConstantNode(value);
    }
    return parseParentheses(state);
  }
  function parseParentheses(state) {
    var node;
    if (state.token === "(") {
      openParams(state);
      getToken(state);
      node = parseAssignment(state);
      if (state.token !== ")") {
        throw createSyntaxError(state, "Parenthesis ) expected");
      }
      closeParams(state);
      getToken(state);
      node = new ParenthesisNode(node);
      node = parseAccessors(state, node);
      return node;
    }
    return parseEnd(state);
  }
  function parseEnd(state) {
    if (state.token === "") {
      throw createSyntaxError(state, "Unexpected end of expression");
    } else {
      throw createSyntaxError(state, "Value expected");
    }
  }
  function col(state) {
    return state.index - state.token.length + 1;
  }
  function createSyntaxError(state, message) {
    var c = col(state);
    var error2 = new SyntaxError(message + " (char " + c + ")");
    error2.char = c;
    return error2;
  }
  function createError(state, message) {
    var c = col(state);
    var error2 = new SyntaxError(message + " (char " + c + ")");
    error2.char = c;
    return error2;
  }
  typed.addConversion({
    from: "string",
    to: "Node",
    convert: parse2
  });
  return parse2;
});

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/expression/function/compile.js
var name20 = "compile";
var dependencies21 = ["typed", "parse"];
var createCompile = /* @__PURE__ */ factory(name20, dependencies21, (_ref) => {
  var {
    typed,
    parse: parse2
  } = _ref;
  return typed(name20, {
    string: function string3(expr) {
      return parse2(expr).compile();
    },
    "Array | Matrix": function Array__Matrix(expr) {
      return deepMap2(expr, function(entry) {
        return parse2(entry).compile();
      });
    }
  });
});

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/expression/function/evaluate.js
var name21 = "evaluate";
var dependencies22 = ["typed", "parse"];
var createEvaluate = /* @__PURE__ */ factory(name21, dependencies22, (_ref) => {
  var {
    typed,
    parse: parse2
  } = _ref;
  return typed(name21, {
    string: function string3(expr) {
      var scope = createEmptyMap();
      return parse2(expr).compile().evaluate(scope);
    },
    "string, Map | Object": function string_Map__Object(expr, scope) {
      return parse2(expr).compile().evaluate(scope);
    },
    "Array | Matrix": function Array__Matrix(expr) {
      var scope = createEmptyMap();
      return deepMap2(expr, function(entry) {
        return parse2(entry).compile().evaluate(scope);
      });
    },
    "Array | Matrix, Map | Object": function Array__Matrix_Map__Object(expr, scope) {
      return deepMap2(expr, function(entry) {
        return parse2(entry).compile().evaluate(scope);
      });
    }
  });
});

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/function/matrix/size.js
var name22 = "size";
var dependencies23 = ["typed"];
var createSize = /* @__PURE__ */ factory(name22, dependencies23, (_ref) => {
  var {
    typed
  } = _ref;
  return typed(name22, {
    Matrix: (x) => x.size(),
    Array: arraySize2,
    string: (x) => [x.length],
    // scalar
    "number | Complex | BigNumber | Unit | boolean | null": (_x) => []
  });
});

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/function/utils/isBounded.js
var name23 = "isBounded";
var dependencies24 = ["typed"];
var createIsBounded = /* @__PURE__ */ factory(name23, dependencies24, (_ref) => {
  var {
    typed
  } = _ref;
  return typed(name23, {
    number: (n) => Number.isFinite(n),
    "BigNumber | Complex": (x) => x.isFinite(),
    "bigint | Fraction": () => true,
    "null | undefined": () => false,
    Unit: typed.referToSelf((self) => (x) => self(x.value)),
    "Array | Matrix": typed.referToSelf((self) => (A) => {
      if (!Array.isArray(A)) A = A.valueOf();
      return A.every((entry) => self(entry));
    })
  });
});

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/function/utils/numeric.js
var name24 = "numeric";
var dependencies25 = ["number", "?bignumber", "?fraction"];
var createNumeric = /* @__PURE__ */ factory(name24, dependencies25, (_ref) => {
  var {
    number: _number2,
    bignumber,
    fraction
  } = _ref;
  var validInputTypes = {
    string: true,
    number: true,
    BigNumber: true,
    Fraction: true
  };
  var validOutputTypes = {
    number: (x) => _number2(x),
    BigNumber: bignumber ? (x) => bignumber(x) : noBignumber,
    bigint: (x) => BigInt(x),
    Fraction: fraction ? (x) => fraction(x) : noFraction
  };
  return function numeric2(value) {
    var outputType = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : "number";
    var check = arguments.length > 2 ? arguments[2] : void 0;
    if (check !== void 0) {
      throw new SyntaxError("numeric() takes one or two arguments");
    }
    var inputType = typeOf(value);
    if (!(inputType in validInputTypes)) {
      throw new TypeError("Cannot convert " + value + ' of type "' + inputType + '"; valid input types are ' + Object.keys(validInputTypes).join(", "));
    }
    if (!(outputType in validOutputTypes)) {
      throw new TypeError("Cannot convert " + value + ' to type "' + outputType + '"; valid output types are ' + Object.keys(validOutputTypes).join(", "));
    }
    if (outputType === inputType) {
      return value;
    } else {
      return validOutputTypes[outputType](value);
    }
  };
});

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/factoriesNumber.js
var createUnaryMinus = /* @__PURE__ */ createNumberFactory("unaryMinus", unaryMinusNumber);
var createUnaryPlus = /* @__PURE__ */ createNumberFactory("unaryPlus", unaryPlusNumber);
var createMod = /* @__PURE__ */ createNumberFactory("mod", modNumber);
var createMultiply = /* @__PURE__ */ createNumberFactory("multiply", multiplyNumber);
var createSubtract = /* @__PURE__ */ createNumberFactory("subtract", subtractNumber);
var createPow = /* @__PURE__ */ createNumberFactory("pow", powNumber);
var createAdd = /* @__PURE__ */ createNumberFactory("add", addNumber);
var createDivide = /* @__PURE__ */ createNumberFactory("divide", divideNumber);
var createMatrix = /* @__PURE__ */ factory("matrix", [], () => noMatrix);
var createSubset = /* @__PURE__ */ factory("subset", [], () => noSubset);
var createCombinations = createNumberFactory("combinations", combinationsNumber);
var createGamma = createNumberFactory("gamma", gammaNumber);
var createLgamma = createNumberFactory("lgamma", lgammaNumber);
function createNumberFactory(name25, fn) {
  return factory(name25, ["typed"], (_ref) => {
    var {
      typed
    } = _ref;
    return typed(fn);
  });
}

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/error/ArgumentsError.js
function ArgumentsError(fn, count, min, max) {
  if (!(this instanceof ArgumentsError)) {
    throw new SyntaxError("Constructor must be called with the new operator");
  }
  this.fn = fn;
  this.count = count;
  this.min = min;
  this.max = max;
  this.message = "Wrong number of arguments in function " + fn + " (" + count + " provided, " + min + (max !== void 0 && max !== null ? "-" + max : "") + " expected)";
  this.stack = new Error().stack;
}
ArgumentsError.prototype = new Error();
ArgumentsError.prototype.constructor = Error;
ArgumentsError.prototype.name = "ArgumentsError";
ArgumentsError.prototype.isArgumentsError = true;

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesTyped.generated.js
var typedDependencies = {
  createTyped
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesNode.generated.js
var NodeDependencies = {
  createNode
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesSubset.generated.js
var subsetDependencies = {
  createSubset
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesAccessorNode.generated.js
var AccessorNodeDependencies = {
  NodeDependencies,
  subsetDependencies,
  createAccessorNode
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesAdd.generated.js
var addDependencies = {
  typedDependencies,
  createAdd
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesArrayNode.generated.js
var ArrayNodeDependencies = {
  NodeDependencies,
  createArrayNode
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesMatrix.generated.js
var matrixDependencies = {
  createMatrix
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesAssignmentNode.generated.js
var AssignmentNodeDependencies = {
  matrixDependencies,
  NodeDependencies,
  subsetDependencies,
  createAssignmentNode
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesNumber.generated.js
var numberDependencies = {
  typedDependencies,
  createNumber
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesPow.generated.js
var powDependencies = {
  typedDependencies,
  createPow
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesResultSet.generated.js
var ResultSetDependencies = {
  createResultSet
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesBlockNode.generated.js
var BlockNodeDependencies = {
  NodeDependencies,
  ResultSetDependencies,
  createBlockNode
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesConditionalNode.generated.js
var ConditionalNodeDependencies = {
  NodeDependencies,
  createConditionalNode
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesIsBounded.generated.js
var isBoundedDependencies = {
  typedDependencies,
  createIsBounded
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesConstantNode.generated.js
var ConstantNodeDependencies = {
  NodeDependencies,
  isBoundedDependencies,
  createConstantNode
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesFunctionAssignmentNode.generated.js
var FunctionAssignmentNodeDependencies = {
  NodeDependencies,
  typedDependencies,
  createFunctionAssignmentNode
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesSymbolNode.generated.js
var SymbolNodeDependencies = {
  NodeDependencies,
  createSymbolNode
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesFunctionNode.generated.js
var FunctionNodeDependencies = {
  NodeDependencies,
  SymbolNodeDependencies,
  createFunctionNode
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesSize.generated.js
var sizeDependencies = {
  typedDependencies,
  createSize
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesIndexNode.generated.js
var IndexNodeDependencies = {
  NodeDependencies,
  sizeDependencies,
  createIndexNode
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesObjectNode.generated.js
var ObjectNodeDependencies = {
  NodeDependencies,
  createObjectNode
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesOperatorNode.generated.js
var OperatorNodeDependencies = {
  NodeDependencies,
  createOperatorNode
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesParenthesisNode.generated.js
var ParenthesisNodeDependencies = {
  NodeDependencies,
  createParenthesisNode
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesRangeNode.generated.js
var RangeNodeDependencies = {
  NodeDependencies,
  createRangeNode
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesRelationalNode.generated.js
var RelationalNodeDependencies = {
  NodeDependencies,
  createRelationalNode
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesNumeric.generated.js
var numericDependencies = {
  numberDependencies,
  createNumeric
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesParse.generated.js
var parseDependencies = {
  AccessorNodeDependencies,
  ArrayNodeDependencies,
  AssignmentNodeDependencies,
  BlockNodeDependencies,
  ConditionalNodeDependencies,
  ConstantNodeDependencies,
  FunctionAssignmentNodeDependencies,
  FunctionNodeDependencies,
  IndexNodeDependencies,
  ObjectNodeDependencies,
  OperatorNodeDependencies,
  ParenthesisNodeDependencies,
  RangeNodeDependencies,
  RelationalNodeDependencies,
  SymbolNodeDependencies,
  numericDependencies,
  typedDependencies,
  createParse
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesCompile.generated.js
var compileDependencies = {
  parseDependencies,
  typedDependencies,
  createCompile
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesDivide.generated.js
var divideDependencies = {
  typedDependencies,
  createDivide
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesMultiply.generated.js
var multiplyDependencies = {
  typedDependencies,
  createMultiply
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesSubtract.generated.js
var subtractDependencies = {
  typedDependencies,
  createSubtract
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesUnaryPlus.generated.js
var unaryPlusDependencies = {
  typedDependencies,
  createUnaryPlus
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesEvaluate.generated.js
var evaluateDependencies = {
  parseDependencies,
  typedDependencies,
  createEvaluate
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesMod.generated.js
var modDependencies = {
  typedDependencies,
  createMod
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/entry/dependenciesNumber/dependenciesUnaryMinus.generated.js
var unaryMinusDependencies = {
  typedDependencies,
  createUnaryMinus
};

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/utils/emitter.js
var import_tiny_emitter = __toESM(require_tiny_emitter(), 1);
function mixin(obj) {
  var emitter = new import_tiny_emitter.default();
  obj.on = emitter.on.bind(emitter);
  obj.off = emitter.off.bind(emitter);
  obj.once = emitter.once.bind(emitter);
  obj.emit = emitter.emit.bind(emitter);
  return obj;
}

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/core/function/import.js
function importFactory(typed, load, math2, importedFactories) {
  function mathImport(functions, options) {
    var num2 = arguments.length;
    if (num2 !== 1 && num2 !== 2) {
      throw new ArgumentsError("import", num2, 1, 2);
    }
    if (!options) {
      options = {};
    }
    function flattenImports(flatValues2, value2, name26) {
      if (Array.isArray(value2)) {
        value2.forEach((item) => flattenImports(flatValues2, item));
      } else if (isObject2(value2) || isModule(value2)) {
        for (var _name in value2) {
          if (hasOwnProperty(value2, _name)) {
            flattenImports(flatValues2, value2[_name], _name);
          }
        }
      } else if (isFactory(value2) || name26 !== void 0) {
        var flatName = isFactory(value2) ? isTransformFunctionFactory(value2) ? value2.fn + ".transform" : value2.fn : name26;
        if (hasOwnProperty(flatValues2, flatName) && flatValues2[flatName] !== value2 && !options.silent) {
          throw new Error('Cannot import "' + flatName + '" twice');
        }
        flatValues2[flatName] = value2;
      } else {
        if (!options.silent) {
          throw new TypeError("Factory, Object, or Array expected");
        }
      }
    }
    var flatValues = {};
    flattenImports(flatValues, functions);
    for (var name25 in flatValues) {
      if (hasOwnProperty(flatValues, name25)) {
        var value = flatValues[name25];
        if (isFactory(value)) {
          _importFactory(value, options);
        } else if (isSupportedType(value)) {
          _import(name25, value, options);
        } else {
          if (!options.silent) {
            throw new TypeError("Factory, Object, or Array expected");
          }
        }
      }
    }
  }
  function _import(name25, value, options) {
    var _math$Unit;
    if (options.wrap && typeof value === "function") {
      value = _wrap(value);
    }
    if (hasTypedFunctionSignature(value)) {
      value = typed(name25, {
        [value.signature]: value
      });
    }
    if (typed.isTypedFunction(math2[name25]) && typed.isTypedFunction(value)) {
      if (options.override) {
        value = typed(name25, value.signatures);
      } else {
        value = typed(math2[name25], value);
      }
      math2[name25] = value;
      delete importedFactories[name25];
      _importTransform(name25, value);
      math2.emit("import", name25, function resolver() {
        return value;
      });
      return;
    }
    var isDefined = math2[name25] !== void 0;
    var isValuelessUnit = (_math$Unit = math2.Unit) === null || _math$Unit === void 0 ? void 0 : _math$Unit.isValuelessUnit(name25);
    if (!isDefined && !isValuelessUnit || options.override) {
      math2[name25] = value;
      delete importedFactories[name25];
      _importTransform(name25, value);
      math2.emit("import", name25, function resolver() {
        return value;
      });
      return;
    }
    if (!options.silent) {
      throw new Error('Cannot import "' + name25 + '": already exists');
    }
  }
  function _importTransform(name25, value) {
    if (value && typeof value.transform === "function") {
      math2.expression.transform[name25] = value.transform;
      if (allowedInExpressions(name25)) {
        math2.expression.mathWithTransform[name25] = value.transform;
      }
    } else {
      delete math2.expression.transform[name25];
      if (allowedInExpressions(name25)) {
        math2.expression.mathWithTransform[name25] = value;
      }
    }
  }
  function _deleteTransform(name25) {
    delete math2.expression.transform[name25];
    if (allowedInExpressions(name25)) {
      math2.expression.mathWithTransform[name25] = math2[name25];
    } else {
      delete math2.expression.mathWithTransform[name25];
    }
  }
  function _wrap(fn) {
    var wrapper = function wrapper2() {
      var args = [];
      for (var i = 0, len = arguments.length; i < len; i++) {
        var arg = arguments[i];
        args[i] = arg && arg.valueOf();
      }
      return fn.apply(math2, args);
    };
    if (fn.transform) {
      wrapper.transform = fn.transform;
    }
    return wrapper;
  }
  function _importFactory(factory2, options) {
    var _factory$meta$formerl, _factory$meta;
    var name25 = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : factory2.fn;
    if (name25.includes(".")) {
      throw new Error("Factory name should not contain a nested path. Name: " + JSON.stringify(name25));
    }
    var namespace = isTransformFunctionFactory(factory2) ? math2.expression.transform : math2;
    var existingTransform = name25 in math2.expression.transform;
    var existing = hasOwnProperty(namespace, name25) ? namespace[name25] : void 0;
    var resolver = function resolver2() {
      var dependencies26 = {};
      factory2.dependencies.map(stripOptionalNotation).forEach((dependency) => {
        if (dependency.includes(".")) {
          throw new Error("Factory dependency should not contain a nested path. Name: " + JSON.stringify(dependency));
        }
        if (dependency === "math") {
          dependencies26.math = math2;
        } else if (dependency === "mathWithTransform") {
          dependencies26.mathWithTransform = math2.expression.mathWithTransform;
        } else if (dependency === "classes") {
          dependencies26.classes = math2;
        } else {
          dependencies26[dependency] = math2[dependency];
        }
      });
      var instance = /* @__PURE__ */ factory2(dependencies26);
      if (instance && typeof instance.transform === "function") {
        throw new Error('Transforms cannot be attached to factory functions. Please create a separate function for it with export const path = "expression.transform"');
      }
      if (existing === void 0 || options.override) {
        return instance;
      }
      if (typed.isTypedFunction(existing) && typed.isTypedFunction(instance)) {
        return typed(existing, instance);
      }
      if (options.silent) {
        return existing;
      } else {
        throw new Error('Cannot import "' + name25 + '": already exists');
      }
    };
    var former = (_factory$meta$formerl = (_factory$meta = factory2.meta) === null || _factory$meta === void 0 ? void 0 : _factory$meta.formerly) !== null && _factory$meta$formerl !== void 0 ? _factory$meta$formerl : "";
    var needsTransform = isTransformFunctionFactory(factory2) || factoryAllowedInExpressions(factory2);
    var withTransform = math2.expression.mathWithTransform;
    if (!factory2.meta || factory2.meta.lazy !== false) {
      lazy(namespace, name25, resolver);
      if (former) lazy(namespace, former, resolver);
      if (existing && existingTransform) {
        _deleteTransform(name25);
        if (former) _deleteTransform(former);
      } else {
        if (needsTransform) {
          lazy(withTransform, name25, () => namespace[name25]);
          if (former) lazy(withTransform, former, () => namespace[name25]);
        }
      }
    } else {
      namespace[name25] = resolver();
      if (former) namespace[former] = namespace[name25];
      if (existing && existingTransform) {
        _deleteTransform(name25);
        if (former) _deleteTransform(former);
      } else {
        if (needsTransform) {
          lazy(withTransform, name25, () => namespace[name25]);
          if (former) lazy(withTransform, former, () => namespace[name25]);
        }
      }
    }
    importedFactories[name25] = factory2;
    math2.emit("import", name25, resolver);
  }
  function isSupportedType(object2) {
    return typeof object2 === "function" || typeof object2 === "number" || typeof object2 === "string" || typeof object2 === "boolean" || object2 === null || isUnit(object2) || isComplex(object2) || isBigNumber(object2) || isFraction(object2) || isMatrix(object2) || Array.isArray(object2);
  }
  function isModule(object2) {
    return typeof object2 === "object" && object2[Symbol.toStringTag] === "Module";
  }
  function hasTypedFunctionSignature(fn) {
    return typeof fn === "function" && typeof fn.signature === "string";
  }
  function allowedInExpressions(name25) {
    return !hasOwnProperty(unsafe, name25);
  }
  function factoryAllowedInExpressions(factory2) {
    return !factory2.fn.includes(".") && // FIXME: make checking on path redundant, check on meta data instead
    !hasOwnProperty(unsafe, factory2.fn) && (!factory2.meta || !factory2.meta.isClass);
  }
  function isTransformFunctionFactory(factory2) {
    return factory2 !== void 0 && factory2.meta !== void 0 && factory2.meta.isTransformFunction === true || false;
  }
  var unsafe = {
    expression: true,
    type: true,
    docs: true,
    error: true,
    json: true,
    chain: true
    // chain method not supported. Note that there is a unit chain too.
  };
  return mathImport;
}

// node_modules/.pnpm/mathjs@15.2.0/node_modules/mathjs/lib/esm/core/create.js
function create2(factories, config2) {
  var configInternal = _extends({}, DEFAULT_CONFIG, config2);
  if (typeof Object.create !== "function") {
    throw new Error("ES5 not supported by this JavaScript engine. Please load the es5-shim and es5-sham library for compatibility.");
  }
  var math2 = mixin({
    // only here for backward compatibility for legacy factory functions
    isNumber,
    isComplex,
    isBigNumber,
    isBigInt,
    isFraction,
    isUnit,
    isString,
    isArray,
    isMatrix,
    isCollection,
    isDenseMatrix,
    isSparseMatrix,
    isRange,
    isIndex,
    isBoolean,
    isResultSet,
    isHelp,
    isFunction,
    isDate,
    isRegExp,
    isObject: isObject2,
    isMap,
    isPartitionedMap,
    isObjectWrappingMap,
    isNull,
    isUndefined,
    isAccessorNode,
    isArrayNode,
    isAssignmentNode,
    isBlockNode,
    isConditionalNode,
    isConstantNode,
    isFunctionAssignmentNode,
    isFunctionNode,
    isIndexNode,
    isNode,
    isObjectNode,
    isOperatorNode,
    isParenthesisNode,
    isRangeNode,
    isRelationalNode,
    isSymbolNode,
    isChain
  });
  math2.config = configFactory(configInternal, math2.emit);
  math2.expression = {
    transform: {},
    mathWithTransform: {
      config: math2.config
    }
  };
  var legacyFactories = [];
  var legacyInstances = [];
  function load(factory2) {
    if (isFactory(factory2)) {
      return factory2(math2);
    }
    var firstProperty = factory2[Object.keys(factory2)[0]];
    if (isFactory(firstProperty)) {
      return firstProperty(math2);
    }
    if (!isLegacyFactory(factory2)) {
      console.warn("Factory object with properties `type`, `name`, and `factory` expected", factory2);
      throw new Error("Factory object with properties `type`, `name`, and `factory` expected");
    }
    var index = legacyFactories.indexOf(factory2);
    var instance;
    if (index === -1) {
      if (factory2.math === true) {
        instance = factory2.factory(math2.type, configInternal, load, math2.typed, math2);
      } else {
        instance = factory2.factory(math2.type, configInternal, load, math2.typed);
      }
      legacyFactories.push(factory2);
      legacyInstances.push(instance);
    } else {
      instance = legacyInstances[index];
    }
    return instance;
  }
  var importedFactories = {};
  function lazyTyped() {
    for (var _len = arguments.length, args = new Array(_len), _key = 0; _key < _len; _key++) {
      args[_key] = arguments[_key];
    }
    return math2.typed.apply(math2.typed, args);
  }
  lazyTyped.isTypedFunction = typed_function_default.isTypedFunction;
  var internalImport = importFactory(lazyTyped, load, math2, importedFactories);
  math2.import = internalImport;
  math2.on("config", () => {
    Object.values(importedFactories).forEach((factory2) => {
      if (factory2 && factory2.meta && factory2.meta.recreateOnConfigChange) {
        internalImport(factory2, {
          override: true
        });
      }
    });
  });
  math2.create = create2.bind(null, factories);
  math2.factory = factory;
  math2.import(Object.values(deepFlatten(factories)));
  math2.ArgumentsError = ArgumentsError;
  math2.DimensionError = DimensionError;
  math2.IndexError = IndexError;
  return math2;
}

// packages/graph-kit/src/evaluate.ts
var CalcError = class extends Error {
};
var mode = "rad";
var allowTrig = true;
var allowLogExp = true;
var DEG_PER_RAD = Math.PI / 180;
var toRad = (x) => mode === "deg" ? x * DEG_PER_RAD : x;
var fromRad = (x) => mode === "deg" ? x / DEG_PER_RAD : x;
var trigGate = () => {
  if (!allowTrig) throw new CalcError("Trig functions are turned off here");
};
var logExpGate = () => {
  if (!allowLogExp) throw new CalcError("Log/exp functions are turned off here");
};
function factorial(n) {
  if (n < 0 || !Number.isInteger(n)) {
    throw new CalcError("Factorial needs a whole number \u2265 0");
  }
  let r = 1;
  for (let k = 2; k <= n; k++) r *= k;
  return r;
}
function countArgs(n, r) {
  if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n) {
    throw new CalcError("nPr and nCr need whole numbers with r \u2264 n");
  }
}
function nPr(n, r) {
  countArgs(n, r);
  let out = 1;
  for (let k = n - r + 1; k <= n; k++) out *= k;
  return out;
}
function nCr(n, r) {
  countArgs(n, r);
  const s = Math.min(r, n - r);
  let out = 1;
  for (let k = 1; k <= s; k++) out = out * (n - s + k) / k;
  return Math.round(out);
}
function spread(name25, xs) {
  if (xs.length === 0) throw new CalcError(`${name25} needs at least one number`);
  return xs;
}
function statMedian(...xs) {
  const s = [...spread("median", xs)].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}
function statMode(...xs) {
  const counts = /* @__PURE__ */ new Map();
  for (const v of spread("mode", xs)) counts.set(v, (counts.get(v) ?? 0) + 1);
  let best = Number.NaN;
  let bestCount = 0;
  for (const [v, c] of counts) {
    if (c > bestCount || c === bestCount && v < best) {
      best = v;
      bestCount = c;
    }
  }
  return best;
}
function statSum(...xs) {
  return spread("sum", xs).reduce((s, v) => s + v, 0);
}
function statVariance(...xs) {
  const m = statSum(...spread("variance", xs)) / xs.length;
  return xs.reduce((s, v) => s + (v - m) * (v - m), 0) / xs.length;
}
function statStd(...xs) {
  return Math.sqrt(statVariance(...spread("std", xs)));
}
var math = create2({
  evaluateDependencies,
  compileDependencies,
  parseDependencies,
  addDependencies,
  subtractDependencies,
  multiplyDependencies,
  divideDependencies,
  powDependencies,
  unaryMinusDependencies,
  unaryPlusDependencies,
  modDependencies
});
var PROVIDED = {
  pi: Math.PI,
  e: Math.E,
  sin: (x) => (trigGate(), Math.sin(toRad(x))),
  cos: (x) => (trigGate(), Math.cos(toRad(x))),
  tan: (x) => (trigGate(), Math.tan(toRad(x))),
  asin: (x) => (trigGate(), fromRad(Math.asin(x))),
  acos: (x) => (trigGate(), fromRad(Math.acos(x))),
  atan: (x) => (trigGate(), fromRad(Math.atan(x))),
  ln: (x) => (logExpGate(), Math.log(x)),
  log: (x) => (logExpGate(), Math.log10(x)),
  // base-10 (math.js's log is natural)
  logBase: (x, b) => (logExpGate(), Math.log(x) / Math.log(b)),
  exp: (x) => (logExpGate(), Math.exp(x)),
  sqrt: (x) => Math.sqrt(x),
  nthRoot: (x, n) => x < 0 && n % 2 !== 0 ? -Math.pow(-x, 1 / n) : Math.pow(x, 1 / n),
  abs: (x) => Math.abs(x),
  factorial,
  // Reciprocal trig rides the trig gate + angle mode like sin/cos/tan. The
  // inverses use the school-convention ranges (acot in (0, π)).
  sec: (x) => (trigGate(), 1 / Math.cos(toRad(x))),
  csc: (x) => (trigGate(), 1 / Math.sin(toRad(x))),
  cot: (x) => (trigGate(), 1 / Math.tan(toRad(x))),
  asec: (x) => (trigGate(), fromRad(Math.acos(1 / x))),
  acsc: (x) => (trigGate(), fromRad(Math.asin(1 / x))),
  acot: (x) => (trigGate(), fromRad(Math.PI / 2 - Math.atan(x))),
  // Hyperbolics sit behind the trig gate too (a teacher untoggling "trig"
  // expects the whole family gone) but take REAL arguments — never
  // angle-converted (author call, calculator-parity design pass item 3).
  sinh: (x) => (trigGate(), Math.sinh(x)),
  cosh: (x) => (trigGate(), Math.cosh(x)),
  tanh: (x) => (trigGate(), Math.tanh(x)),
  asinh: (x) => (trigGate(), Math.asinh(x)),
  acosh: (x) => (trigGate(), Math.acosh(x)),
  atanh: (x) => (trigGate(), Math.atanh(x)),
  // Rounding / integer helpers — ungated. round takes an optional digit count.
  floor: (x) => Math.floor(x),
  ceil: (x) => Math.ceil(x),
  round: (x, digits2 = 0) => {
    const p = Math.pow(10, digits2);
    return Math.round(x * p) / p;
  },
  sign: (x) => Math.sign(x),
  // Counting + aggregates — ungated. Every aggregate is variadic.
  nPr,
  nCr,
  min: (...xs) => Math.min(...spread("min", xs)),
  max: (...xs) => Math.max(...spread("max", xs)),
  mean: (...xs) => spread("mean", xs).reduce((s, v) => s + v, 0) / xs.length,
  median: statMedian,
  mode: statMode,
  sum: statSum,
  std: statStd,
  variance: statVariance
};
math.import(PROVIDED, { override: true });
var PROVIDED_NAMES = Object.freeze(Object.keys(PROVIDED));
function parseNormalized(expr) {
  if (!expr) return null;
  try {
    return math.parse(expr);
  } catch {
    return null;
  }
}
var SPACED_FN_RES = [
  "asinh",
  "acosh",
  "atanh",
  "asec",
  "acsc",
  "acot",
  "floor",
  "ceil",
  "round",
  "sign",
  // `mode` must reassemble HERE, before the infix `mod` pass below would read
  // the spaced `m o d e(` as `mod e(`.
  "variance",
  "median",
  "mode",
  "mean",
  "min",
  "max",
  "sum",
  "std",
  "nPr",
  "nCr"
].map((name25) => ({
  name: name25,
  // Letter-boundary lookarounds, not \b: MathLive omits the space between a
  // digit and a letter ("2f l o o r(…)"), where \b would fail to anchor.
  re: new RegExp(
    "(?<![a-zA-Z])" + name25.split("").join("\\s*") + "\\s*(?=\\()",
    "g"
  )
}));
function normalizeAsciiMath(ascii) {
  let s = ascii;
  s = s.replace(/≤/g, "<=").replace(/≥/g, ">=");
  for (const { name: name25, re } of SPACED_FN_RES) s = s.replace(re, name25);
  s = s.replace(/(?<![a-zA-Z])m\s*o\s*d(?![a-zA-Z])/g, " mod ");
  s = s.replace(
    /\b(sinh|cosh|tanh|sin|cos|tan|sec|csc|cot)\s*\^\s*\(\s*-1\s*\)/g,
    (_m, f) => "a" + f
  );
  s = s.replace(
    /\blog\s*_\s*(\d+(?:\.\d+)?)\s*\(([^()]*)\)/g,
    "logBase($2,$1)"
  );
  s = s.replace(/\broot\((\d+(?:\.\d+)?)\)\(([^()]*)\)/g, "nthRoot($2,$1)");
  s = s.replace(/-:/g, "/").replace(/\bxx\b/g, "*").replace(/\*\*/g, "^");
  s = s.replace(/\|([^|]+)\|/g, "abs($1)");
  s = s.replace(
    /\b(asinh|acosh|atanh|sinh|cosh|tanh|asin|acos|atan|asec|acsc|acot|sin|cos|tan|sec|csc|cot|ln|log|sqrt|abs|exp|nthRoot|logBase|floor|ceil|round|sign|nPr|nCr|min|max|mean|median|mode|sum|std|variance|mod)\s+\(/g,
    "$1("
  );
  s = s.replace(
    /\b(asinh|acosh|atanh|sinh|cosh|tanh|asin|acos|atan|asec|acsc|acot|sin|cos|tan|sec|csc|cot|ln|log|sqrt|abs|exp|floor|ceil|round|sign)\s+(\d+(?:\.\d+)?|pi|e)\b/g,
    "$1($2)"
  );
  return s.trim();
}
function compileFunction(ascii, opts = {}) {
  const expr = normalizeAsciiMath(ascii);
  if (!expr) return null;
  let compiled;
  try {
    compiled = math.compile(expr);
  } catch {
    return null;
  }
  const m = opts.angleMode ?? "rad";
  const at = opts.allowTrig ?? true;
  const ale = opts.allowLogExp ?? true;
  const scratch = { x: 0 };
  return (xVal, vars) => {
    mode = m;
    allowTrig = at;
    allowLogExp = ale;
    if (vars) Object.assign(scratch, vars);
    scratch.x = xVal;
    try {
      const v = compiled.evaluate(scratch);
      return typeof v === "number" && Number.isFinite(v) ? v : NaN;
    } catch {
      return NaN;
    }
  };
}
function freeVariables(ascii) {
  const expr = normalizeAsciiMath(ascii);
  if (!expr) return [];
  let root;
  try {
    root = math.parse(expr);
  } catch {
    return [];
  }
  const names = /* @__PURE__ */ new Set();
  root.traverse((node, path, parent) => {
    const n = node;
    const p = parent;
    if (!n.isSymbolNode || typeof n.name !== "string") return;
    if (p && p.isFunctionNode && path === "fn") return;
    if (n.name === "pi" || n.name === "e") return;
    names.add(n.name);
  });
  return [...names];
}

// packages/graph-kit/src/math-form.ts
var FORM_REWRITES = Object.freeze([
  "1 parentheses, spacing and multiplication spelling are not shape",
  "2 + and \xD7 are flattened and their operands sorted",
  "3 subtraction is adding a negative; a sign on a number is the number\u2019s sign",
  "4 number leaves compare by value and are never folded together (student side)",
  "5 division stays division; one sign moves to the front, two signs stay",
  "6 powers are not products",
  "7 precedence is math.js\u2019s: -2^2 is -(2^2)",
  "8 a MathLive fraction coefficient is one factor; a mixed number is its improper fraction (A4)",
  "9 a product over a NUMERIC denominator is that fraction as a coefficient (A2)",
  "10 negating two factors of a product is the same shape: canonical sign per bracket (A3)"
]);
var MAX_SHAPE_NODES = 256;
var MAX_SHAPE_DEPTH = 96;
var VULGAR = /* @__PURE__ */ new Map([
  ["\xBD", "(1)/(2)"],
  ["\u2153", "(1)/(3)"],
  ["\u2154", "(2)/(3)"],
  ["\xBC", "(1)/(4)"],
  ["\xBE", "(3)/(4)"],
  ["\u2155", "(1)/(5)"],
  ["\u2156", "(2)/(5)"],
  ["\u2157", "(3)/(5)"],
  ["\u2158", "(4)/(5)"],
  ["\u2159", "(1)/(6)"],
  ["\u215A", "(5)/(6)"],
  ["\u2150", "(1)/(7)"],
  ["\u215B", "(1)/(8)"],
  ["\u215C", "(3)/(8)"],
  ["\u215D", "(5)/(8)"],
  ["\u215E", "(7)/(8)"],
  ["\u2151", "(1)/(9)"],
  ["\u2152", "(1)/(10)"]
]);
var VULGAR_RE = new RegExp(`[${[...VULGAR.keys()].join("")}]`, "g");
var OPERATOR_GLYPHS = /* @__PURE__ */ new Map([
  // U+2212 is normalize.ts's job on every blank; repeated here so a direct
  // caller (a gap, a test, the importer) reads it the same way.
  ["\u2212", "-"],
  ["\xD7", "*"],
  ["\xB7", "*"],
  ["\u22C5", "*"],
  ["\u2219", "*"],
  ["\xF7", "/"]
]);
var OPERATOR_GLYPH_RE = new RegExp(`[${[...OPERATOR_GLYPHS.keys()].join("")}]`, "g");
var FUNCTION_NAMES = [
  ...PROVIDED_NAMES.filter((n) => n !== "pi" && n !== "e"),
  "logBase",
  "nthRoot"
].filter((n, i, all) => all.indexOf(n) === i).sort((a, b) => b.length - a.length);
var FUNCTION_SET = new Set(FUNCTION_NAMES);
var MIXED_LIMIT = 1e6;
function improper(whole, num2, den) {
  const w = Number(whole);
  const n = Number(num2);
  const d = Number(den);
  if (!(d > 0) || w > MIXED_LIMIT || n > MIXED_LIMIT || d > MIXED_LIMIT) return null;
  return `(${w * d + n}/${d})`;
}
var ALONE = String.raw`(?<![A-Za-z0-9.)^/_])`;
var MIXED_TYPED_RE = new RegExp(
  ALONE + String.raw`(\d+)\s+(\d+)\s*\/\s*(\d+)(?![\d.^(])`,
  "g"
);
var MIXED_MATHLIVE_RE = new RegExp(
  ALONE + String.raw`(\d+)\s*\((\d+)\)\/\((\d+)\)`,
  "g"
);
function groupMathLiveFractions(s) {
  const re = /\)\s*\/\s*\((\d+(?:\.\d+)?)\)(?=\s*[A-Za-z0-9(])/g;
  let out = s;
  let guard = 0;
  for (; ; ) {
    re.lastIndex = 0;
    let m;
    let changed = false;
    while ((m = re.exec(out)) !== null) {
      const close2 = m.index;
      let depth = 0;
      let open = -1;
      for (let i = close2; i >= 0; i--) {
        const ch = out[i];
        if (ch === ")") depth++;
        else if (ch === "(") {
          depth--;
          if (depth === 0) {
            open = i;
            break;
          }
        }
      }
      if (open < 0) continue;
      const head = out.slice(0, open);
      if (/[_.]$/.test(head)) continue;
      const word = /[A-Za-z]+$/.exec(head)?.[0];
      if (word !== void 0 && FUNCTION_NAMES.some((f) => word.endsWith(f))) continue;
      if (head.endsWith("(") && out.slice(m.index + m[0].length).startsWith(")")) continue;
      const end = m.index + m[0].length;
      const group = out.slice(open, end);
      out = `${out.slice(0, open)}(${group})*${out.slice(end)}`;
      changed = true;
      break;
    }
    if (!changed || ++guard > 32) return out;
  }
}
function splitLetters(run) {
  const parts = [];
  for (let i = 0; i < run.length; ) {
    if (run.startsWith("pi", i)) {
      parts.push("pi");
      i += 2;
    } else {
      parts.push(run[i] ?? "");
      i += 1;
    }
  }
  return parts;
}
function splitIdentifiers(s) {
  let out = "";
  let i = 0;
  while (i < s.length) {
    const ch = s[i] ?? "";
    if (/[0-9.]/.test(ch)) {
      const m2 = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(s.slice(i));
      const lit = m2 ? m2[0] : ch;
      out += lit;
      i += lit.length;
      continue;
    }
    if (!/[A-Za-z]/.test(ch)) {
      out += ch;
      i += 1;
      continue;
    }
    const m = /^[A-Za-z0-9_]*/.exec(s.slice(i));
    const ident = m ? m[0] : ch;
    const letters = /^[A-Za-z]+/.exec(ident)?.[0] ?? ch;
    if (ident.includes("_")) {
      out += ident;
      i += ident.length;
      continue;
    }
    i += letters.length;
    const rest = s.slice(i);
    const callNext = /^\s*\(/.test(rest);
    const immediateCall = rest.startsWith("(");
    const spaceNext = /^\s+\S/.test(rest);
    let emitted;
    let starAfter = false;
    if (letters === "mod") {
      emitted = ["mod"];
    } else if (FUNCTION_SET.has(letters) && spaceNext && !callNext) {
      emitted = [letters];
    } else if (immediateCall && FUNCTION_NAMES.some((f) => letters.endsWith(f))) {
      const fn = FUNCTION_NAMES.find((f) => letters.endsWith(f)) ?? letters;
      emitted = [...splitLetters(letters.slice(0, letters.length - fn.length)), fn];
    } else {
      emitted = splitLetters(letters);
      starAfter = callNext;
    }
    let run = emitted.join(" ");
    if (emitted.length > 1 && /\^\s*$/.test(out)) run = `(${run})`;
    if (starAfter) run += "*";
    if (/[A-Za-z0-9)]$/.test(out)) out += " ";
    out += run;
    if (/^[0-9.]/.test(rest)) out += " ";
  }
  return out;
}
function tokenizeMath(input) {
  let s = input.replace(OPERATOR_GLYPH_RE, (g) => OPERATOR_GLYPHS.get(g) ?? g);
  s = s.replace(VULGAR_RE, (g) => VULGAR.get(g) ?? g);
  s = normalizeAsciiMath(s);
  s = s.replace(/\s*\bmod\b\s*/g, " mod ");
  if (!s) return "";
  s = s.replace(MIXED_TYPED_RE, (all, w, n, d) => improper(w, n, d) ?? all);
  s = s.replace(MIXED_MATHLIVE_RE, (all, w, n, d) => improper(w, n, d) ?? all);
  s = groupMathLiveFractions(s);
  s = splitIdentifiers(s);
  return s.trim();
}
var BINARY = {
  add: "add",
  subtract: "sub",
  multiply: "mul",
  divide: "div",
  pow: "pow",
  mod: "mod"
};
function toRaw(node, budget, depth) {
  if (--budget.n < 0 || depth > MAX_SHAPE_DEPTH) return null;
  switch (node.type) {
    case "ConstantNode":
      return typeof node.value === "number" && Number.isFinite(node.value) ? { k: "num", v: node.value } : null;
    case "SymbolNode":
      return typeof node.name === "string" ? { k: "sym", name: node.name } : null;
    case "ParenthesisNode": {
      const a = node.content ? toRaw(node.content, budget, depth + 1) : null;
      return a ? { k: "paren", a } : null;
    }
    case "FunctionNode": {
      const fn = node.fn;
      if (!fn || fn.type !== "SymbolNode" || typeof fn.name !== "string") return null;
      const args = [];
      for (const arg of node.args ?? []) {
        const r = toRaw(arg, budget, depth + 1);
        if (!r) return null;
        args.push(r);
      }
      return { k: "fn", name: fn.name, args };
    }
    case "OperatorNode": {
      const fn = typeof node.fn === "string" ? node.fn : "";
      const args = node.args ?? [];
      if (fn === "unaryMinus" || fn === "unaryPlus" || fn === "factorial") {
        const a2 = args[0] ? toRaw(args[0], budget, depth + 1) : null;
        if (!a2) return null;
        if (fn === "unaryMinus") return { k: "neg", a: a2 };
        if (fn === "unaryPlus") return a2;
        return { k: "fn", name: "factorial", args: [a2] };
      }
      const kind = BINARY[fn];
      if (!kind || args.length !== 2 || !args[0] || !args[1]) return null;
      const a = toRaw(args[0], budget, depth + 1);
      const b = a ? toRaw(args[1], budget, depth + 1) : null;
      return a && b ? { k: kind, a, b } : null;
    }
    default:
      return null;
  }
}
function parseRaw(tokenized) {
  const node = parseNormalized(tokenized);
  if (!node || typeof node !== "object") return null;
  return toRaw(node, { n: MAX_SHAPE_NODES }, 0);
}
var unparen = (r) => r.k === "paren" ? unparen(r.a) : r;
var constOf = (r) => {
  const u = unparen(r);
  return u.k === "num" ? u.v : null;
};
function foldKey(r) {
  const seed = (v) => ({ k: "num", v, s: true });
  const seedOf = (x) => {
    const u = unparen(x);
    return u.k === "num" && u.s ? u.v : null;
  };
  switch (r.k) {
    case "num":
    case "sym":
      return r;
    case "paren": {
      const a = foldKey(r.a);
      const u = unparen(a);
      if (u.k === "num") return seed(u.v);
      if (u.k === "sym") return u;
      return { k: "paren", a };
    }
    case "fn":
      return { k: "fn", name: r.name, args: r.args.map(foldKey) };
    case "neg": {
      const a = foldKey(r.a);
      const u = unparen(a);
      if (u.k === "num") return u.s ? seed(-u.v) : { k: "num", v: -u.v };
      if (u.k === "neg") return u.a;
      return { k: "neg", a };
    }
    default: {
      const a = foldKey(r.a);
      const b = foldKey(r.b);
      const ca = constOf(a);
      const cb = constOf(b);
      const sa = seedOf(a);
      const sb = seedOf(b);
      if (ca !== null && cb !== null && (sa !== null || sb !== null)) {
        if (r.k === "add") return seed(ca + cb);
        if (r.k === "sub") return seed(ca - cb);
        if (r.k === "mul") return seed(ca * cb);
      }
      switch (r.k) {
        case "mul":
          if (sa === 0 || sb === 0) return seed(0);
          if (sa === 1) return b;
          if (sb === 1) return a;
          if (sa === -1) return foldKey({ k: "neg", a: b });
          if (sb === -1) return foldKey({ k: "neg", a });
          break;
        case "add":
          if (sa === 0) return b;
          if (sb === 0) return a;
          break;
        case "sub":
          if (sb === 0) return a;
          if (sa === 0) return foldKey({ k: "neg", a: b });
          break;
        case "pow":
          if (sb === 1) return a;
          if (sb === 0) return seed(1);
          break;
        default:
          break;
      }
      return { k: r.k, a, b };
    }
  }
}
var fmt = (v) => String(Number(v.toPrecision(12)));
function keyOf(s) {
  switch (s.t) {
    case "num":
      return `n${fmt(s.v)}`;
    case "sym":
      return `s${s.name}`;
    case "sum":
      return `+(${s.terms.map(keyOf).join(",")})`;
    case "prod":
      return `${s.neg ? "-" : ""}*(${s.fs.map(keyOf).join(",")})`;
    case "div":
      return `/(${keyOf(s.n)},${keyOf(s.d)})`;
    case "pow":
      return `^(${keyOf(s.b)},${keyOf(s.e)})`;
    case "mod":
      return `%(${keyOf(s.a)},${keyOf(s.b)})`;
    case "fn":
      return `f${s.name}(${s.args.map(keyOf).join(",")})`;
  }
}
var isNeg = (s) => s.t === "prod" && s.neg;
function absShape(s) {
  if (s.t !== "prod" || !s.neg) return s;
  return s.fs.length === 1 ? s.fs[0] : { t: "prod", neg: false, fs: s.fs };
}
function negate(s) {
  if (s.t === "num" && s.v === 0) return s;
  if (s.t === "prod") {
    if (s.neg) return absShape(s);
    return { t: "prod", neg: true, fs: s.fs };
  }
  return { t: "prod", neg: true, fs: [s] };
}
var byKey = (a, b) => {
  const ka = keyOf(a);
  const kb = keyOf(b);
  return ka < kb ? -1 : ka > kb ? 1 : 0;
};
var bySignFree = (a, b) => byKey(absShape(a), absShape(b)) || Number(isNeg(a)) - Number(isNeg(b));
function mkSum(terms) {
  const flat = [];
  for (const t of terms) {
    if (t.t === "sum") flat.push(...t.terms);
    else flat.push(t);
  }
  if (flat.length === 1) return flat[0];
  flat.sort(bySignFree);
  return { t: "sum", terms: flat };
}
function mkProd(factors, negIn) {
  let neg = negIn;
  const fs = [];
  for (const f of factors) {
    if (f.t === "prod") {
      if (f.neg) neg = !neg;
      fs.push(...f.fs);
    } else if (f.t === "num" && f.v === 0) {
      fs.push(f);
    } else {
      fs.push(f);
    }
  }
  if (fs.length >= 2) {
    for (let i = 0; i < fs.length; i++) {
      const f = fs[i];
      if (f.t !== "sum") continue;
      const lead = f.terms[0];
      if (lead && isNeg(lead)) {
        fs[i] = mkSum(f.terms.map(negate));
        neg = !neg;
      }
    }
  }
  fs.sort(byKey);
  if (fs.length === 1 && !neg) return fs[0];
  return { t: "prod", neg, fs };
}
function mkDiv(n, d) {
  const nNeg = isNeg(n);
  const dNeg = isNeg(d);
  if (nNeg && dNeg) return { t: "div", n, d };
  if (nNeg || dNeg) return negate(mkDiv(absShape(n), absShape(d)));
  if (d.t === "num") {
    const fs = n.t === "prod" ? n.fs : [n];
    const nums = fs.filter((f) => f.t === "num");
    const rest = fs.filter((f) => f.t !== "num");
    if (rest.length > 0) {
      const coef = nums.length === 0 ? { t: "num", v: 1 } : nums.length === 1 ? nums[0] : { t: "prod", neg: false, fs: nums };
      return mkProd([{ t: "div", n: coef, d }, ...rest], false);
    }
  }
  return { t: "div", n, d };
}
function shapeOf(r) {
  switch (r.k) {
    case "num":
      return r.v < 0 ? negate({ t: "num", v: -r.v }) : { t: "num", v: r.v };
    case "sym":
      return { t: "sym", name: r.name };
    case "paren":
      return shapeOf(r.a);
    case "neg":
      return negate(shapeOf(r.a));
    case "fn":
      return { t: "fn", name: r.name, args: r.args.map(shapeOf) };
    case "add":
      return mkSum([shapeOf(r.a), shapeOf(r.b)]);
    case "sub":
      return mkSum([shapeOf(r.a), negate(shapeOf(r.b))]);
    case "mul":
      return mkProd([shapeOf(r.a), shapeOf(r.b)], false);
    case "div":
      return mkDiv(shapeOf(r.a), shapeOf(r.b));
    case "pow":
      return { t: "pow", b: shapeOf(r.a), e: shapeOf(r.b) };
    case "mod":
      return { t: "mod", a: shapeOf(r.a), b: shapeOf(r.b) };
  }
}
function mathShape(expr, side) {
  const tokenized = tokenizeMath(expr);
  if (!tokenized) return null;
  const raw = parseRaw(tokenized);
  if (!raw) return null;
  return keyOf(shapeOf(side === "key" ? foldKey(raw) : raw));
}
function atomic(r) {
  return r.k === "num" ? r.v >= 0 : r.k === "sym" || r.k === "paren" || r.k === "fn";
}
function print(r) {
  switch (r.k) {
    case "num":
      return fmt(r.v);
    case "sym":
      return r.name;
    case "paren":
      return `(${print(r.a)})`;
    case "fn":
      return r.name === "factorial" && r.args[0] ? `${atomic(r.args[0]) ? print(r.args[0]) : `(${print(r.args[0])})`}!` : `${r.name}(${r.args.map(print).join(", ")})`;
    case "neg": {
      const inner = print(r.a);
      return r.a.k === "add" || r.a.k === "sub" ? `-(${inner})` : `-${inner}`;
    }
    case "add": {
      const b = unparen(r.b);
      if (b.k === "neg") return `${print(r.a)} - ${printSubRight(b.a)}`;
      if (b.k === "num" && b.v < 0) return `${print(r.a)} - ${fmt(-b.v)}`;
      return `${print(r.a)} + ${print(r.b)}`;
    }
    case "sub":
      return `${print(r.a)} - ${printSubRight(r.b)}`;
    case "mul": {
      const left = r.a.k === "add" || r.a.k === "sub" || r.a.k === "div" ? `(${print(r.a)})` : print(r.a);
      const rb = r.b;
      const right = rb.k === "add" || rb.k === "sub" || rb.k === "div" || rb.k === "neg" || rb.k === "num" && rb.v < 0 ? `(${print(rb)})` : print(rb);
      if (/^[0-9.]/.test(right) || spellsName(left, right)) return `${left} \xD7 ${right}`;
      return `${left}${right}`;
    }
    case "div": {
      const wrap = (x) => atomic(x) ? print(x) : `(${print(x)})`;
      return `${wrap(r.a)}/${wrap(r.b)}`;
    }
    case "pow": {
      const base = atomic(r.a) && !(r.a.k === "num" && r.a.v < 0) ? print(r.a) : `(${print(r.a)})`;
      const exp = atomic(r.b) ? print(r.b) : `(${print(r.b)})`;
      return `${base}^${exp}`;
    }
    case "mod":
      return `${print(r.a)} mod ${print(r.b)}`;
  }
}
function spellsName(left, right) {
  const tail = /[A-Za-z]+$/.exec(left)?.[0] ?? "";
  const head = /^[A-Za-z]+/.exec(right)?.[0] ?? "";
  if (!tail || !head) return false;
  const joined = tail + head;
  const names = ["pi", "xx", "mod", ...FUNCTION_NAMES];
  for (const n of names) {
    for (let at = joined.indexOf(n); at !== -1; at = joined.indexOf(n, at + 1)) {
      if (at < tail.length && at + n.length > tail.length) return true;
    }
  }
  return false;
}
function printSubRight(r) {
  return r.k === "add" || r.k === "sub" || r.k === "neg" || r.k === "num" && r.v < 0 ? `(${print(r)})` : print(r);
}
function displayFormKey(expr) {
  const tokenized = tokenizeMath(expr);
  if (!tokenized) return null;
  const raw = parseRaw(tokenized);
  return raw ? print(foldKey(raw)) : null;
}
function sameShape(student, key) {
  const s = mathShape(student, "student");
  if (s === null) return false;
  const k = mathShape(key, "key");
  return k !== null && s === k;
}

// packages/graph-kit/src/math-equivalent.ts
function hashName(name25) {
  let h = 2166136261;
  for (let i = 0; i < name25.length; i++) {
    h ^= name25.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
var BASE = [
  1.3,
  -2.7,
  0.6,
  -1.1,
  3.2,
  -0.4,
  2.1,
  -3.5,
  0.9,
  -1.8,
  2.6,
  -0.7,
  1.7,
  -2.2
];
function sampleValue(name25, index) {
  const off = hashName(name25) % BASE.length;
  const base = BASE[(index + off) % BASE.length] ?? 1;
  const jitter = (hashName(name25) % 100 / 100 - 0.5) * 0.3;
  return base + jitter;
}
function close(a, b, tol) {
  return Math.abs(a - b) <= tol + 1e-6 * Math.max(1, Math.abs(b));
}
var stripSpace = (s) => s.replace(/\s+/g, "");
function mathEquivalent(student, key, opts = {}) {
  const mode2 = opts.mode ?? "value";
  const ns = tokenizeMath(student);
  const nk = tokenizeMath(key);
  if (!ns || !nk) return false;
  if (mode2 === "form") {
    return valueEquivalent(ns, nk, opts) && sameShape(ns, nk);
  }
  return valueEquivalent(ns, nk, opts);
}
function valueEquivalent(ns, nk, opts) {
  if (stripSpace(ns) === stripSpace(nk)) return true;
  const fs = compileFunction(ns);
  const fk = compileFunction(nk);
  if (!fs || !fk) return false;
  const vars = [.../* @__PURE__ */ new Set([...freeVariables(ns), ...freeVariables(nk)])];
  const tol = opts.tolerance ?? 0;
  const target = opts.samples ?? 12;
  if (vars.length === 0) {
    const s = fs(0);
    const k = fk(0);
    return Number.isFinite(s) && Number.isFinite(k) && close(s, k, tol);
  }
  let valid = 0;
  const maxAttempts = target * 4 + 8;
  for (let i = 0; i < maxAttempts && valid < target; i++) {
    const scope = {};
    for (const v of vars) scope[v] = sampleValue(v, i);
    const xVal = scope.x ?? 0;
    const s = fs(xVal, scope);
    const k = fk(xVal, scope);
    if (!Number.isFinite(s) || !Number.isFinite(k)) continue;
    valid++;
    if (!close(s, k, tol)) return false;
  }
  return valid >= Math.min(target, 4);
}

// packages/graph-kit/src/regression.ts
var fail = (error2) => ({ ok: false, error: error2 });
function distinctXCount(points) {
  return new Set(points.map((p) => p.x)).size;
}
function rSquared(residualSS, totalSS) {
  if (totalSS === 0) return residualSS < 1e-12 ? 1 : 0;
  return 1 - residualSS / totalSS;
}
function linearLeastSquares(pts) {
  const n = pts.length;
  let sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (const p of pts) {
    sx += p.x;
    sy += p.y;
    sxx += p.x * p.x;
    sxy += p.x * p.y;
  }
  const denom = n * sxx - sx * sx;
  if (denom === 0) return null;
  const slope = (n * sxy - sx * sy) / denom;
  const intercept = (sy - slope * sx) / n;
  const meanY = sy / n;
  let ssRes = 0, ssTot = 0;
  for (const p of pts) {
    ssRes += (p.y - (slope * p.x + intercept)) ** 2;
    ssTot += (p.y - meanY) ** 2;
  }
  return { slope, intercept, r2: rSquared(ssRes, ssTot) };
}
function solve3x3(m, rhs) {
  const a = m.map((row, i) => [...row, rhs[i] ?? 0]);
  for (let col = 0; col < 3; col++) {
    let pivot = col;
    for (let r = col + 1; r < 3; r++) {
      if (Math.abs(a[r]?.[col] ?? 0) > Math.abs(a[pivot]?.[col] ?? 0)) pivot = r;
    }
    const pivotRow = a[pivot];
    const colRow = a[col];
    if (!pivotRow || !colRow) return null;
    if (Math.abs(pivotRow[col] ?? 0) < 1e-12) return null;
    if (pivot !== col) {
      a[pivot] = colRow;
      a[col] = pivotRow;
    }
    const base = a[col];
    if (!base) return null;
    for (let r = col + 1; r < 3; r++) {
      const row = a[r];
      if (!row) return null;
      const factor = (row[col] ?? 0) / (base[col] ?? 1);
      for (let c = col; c < 4; c++) row[c] = (row[c] ?? 0) - factor * (base[c] ?? 0);
    }
  }
  const out = [0, 0, 0];
  for (let r = 2; r >= 0; r--) {
    const row = a[r];
    if (!row) return null;
    let sum = row[3] ?? 0;
    for (let c = r + 1; c < 3; c++) sum -= (row[c] ?? 0) * (out[c] ?? 0);
    out[r] = sum / (row[r] ?? 1);
  }
  return out;
}
function solveN(m, rhs) {
  const n = rhs.length;
  const a = m.map((row, i) => [...row, rhs[i] ?? 0]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(a[r]?.[col] ?? 0) > Math.abs(a[pivot]?.[col] ?? 0)) pivot = r;
    }
    const pivotRow = a[pivot];
    const colRow = a[col];
    if (!pivotRow || !colRow) return null;
    if (Math.abs(pivotRow[col] ?? 0) < 1e-12) return null;
    if (pivot !== col) {
      a[pivot] = colRow;
      a[col] = pivotRow;
    }
    const base = a[col];
    if (!base) return null;
    for (let r = col + 1; r < n; r++) {
      const row = a[r];
      if (!row) return null;
      const factor = (row[col] ?? 0) / (base[col] ?? 1);
      for (let c = col; c <= n; c++) row[c] = (row[c] ?? 0) - factor * (base[c] ?? 0);
    }
  }
  const out = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    const row = a[r];
    if (!row) return null;
    let sum = row[n] ?? 0;
    for (let c = r + 1; c < n; c++) sum -= (row[c] ?? 0) * (out[c] ?? 0);
    out[r] = sum / (row[r] ?? 1);
  }
  return out;
}
function polynomialLeastSquares(points, degree) {
  const n = degree + 1;
  const S = new Array(2 * degree + 1).fill(0);
  const T = new Array(n).fill(0);
  for (const p of points) {
    let xp = 1;
    for (let k = 0; k <= 2 * degree; k++) {
      S[k] = (S[k] ?? 0) + xp;
      if (k <= degree) T[k] = (T[k] ?? 0) + xp * p.y;
      xp *= p.x;
    }
  }
  const m = [];
  const rhs = [];
  for (let r = 0; r < n; r++) {
    const row = [];
    for (let j = 0; j < n; j++) row.push(S[2 * degree - r - j] ?? 0);
    m.push(row);
    rhs.push(T[degree - r] ?? 0);
  }
  return solveN(m, rhs);
}
function fitPolynomial(points, degree) {
  const coeffs = polynomialLeastSquares(points, degree);
  if (!coeffs) return null;
  const predict = (x) => {
    let y = 0;
    for (const c of coeffs) y = y * x + c;
    return y;
  };
  let sy = 0;
  for (const p of points) sy += p.y;
  const meanY = sy / points.length;
  let ssRes = 0, ssTot = 0;
  for (const p of points) {
    ssRes += (p.y - predict(p.x)) ** 2;
    ssTot += (p.y - meanY) ** 2;
  }
  return { coeffs, r2: rSquared(ssRes, ssTot), predict };
}
function fitLinear(points) {
  if (points.length < 2) return fail("Add at least 2 points");
  if (distinctXCount(points) < 2)
    return fail("Points need at least 2 different x-values");
  const ls = linearLeastSquares(points);
  if (!ls) return fail("Points need at least 2 different x-values");
  const { slope: a, intercept: b, r2 } = ls;
  return {
    ok: true,
    fit: { model: "linear", a, b, r2 },
    predict: (x) => a * x + b
  };
}
function fitQuadratic(points) {
  if (points.length < 3) return fail("Add at least 3 points");
  if (distinctXCount(points) < 3)
    return fail("Points need at least 3 different x-values");
  let sx = 0, sx2 = 0, sx3 = 0, sx4 = 0, sy = 0, sxy = 0, sx2y = 0;
  const n = points.length;
  for (const p of points) {
    const x2 = p.x * p.x;
    sx += p.x;
    sx2 += x2;
    sx3 += x2 * p.x;
    sx4 += x2 * x2;
    sy += p.y;
    sxy += p.x * p.y;
    sx2y += x2 * p.y;
  }
  const solved = solve3x3(
    [
      [sx4, sx3, sx2],
      [sx3, sx2, sx],
      [sx2, sx, n]
    ],
    [sx2y, sxy, sy]
  );
  if (!solved) return fail("Points need at least 3 different x-values");
  const [a = 0, b = 0, c = 0] = solved;
  const meanY = sy / n;
  let ssRes = 0, ssTot = 0;
  for (const p of points) {
    ssRes += (p.y - (a * p.x * p.x + b * p.x + c)) ** 2;
    ssTot += (p.y - meanY) ** 2;
  }
  return {
    ok: true,
    fit: { model: "quadratic", a, b, c, r2: rSquared(ssRes, ssTot) },
    predict: (x) => a * x * x + b * x + c
  };
}
function fitCubic(points) {
  if (points.length < 4) return fail("Add at least 4 points");
  if (distinctXCount(points) < 4)
    return fail("Points need at least 4 different x-values");
  const out = fitPolynomial(points, 3);
  if (!out) return fail("Points need at least 4 different x-values");
  const [a = 0, b = 0, c = 0, d = 0] = out.coeffs;
  return {
    ok: true,
    fit: { model: "cubic", a, b, c, d, r2: out.r2 },
    predict: out.predict
  };
}
function fitQuartic(points) {
  if (points.length < 5) return fail("Add at least 5 points");
  if (distinctXCount(points) < 5)
    return fail("Points need at least 5 different x-values");
  const out = fitPolynomial(points, 4);
  if (!out) return fail("Points need at least 5 different x-values");
  const [a = 0, b = 0, c = 0, d = 0, e = 0] = out.coeffs;
  return {
    ok: true,
    fit: { model: "quartic", a, b, c, d, e, r2: out.r2 },
    predict: out.predict
  };
}
function fitExponential(points) {
  if (points.length < 2) return fail("Add at least 2 points");
  if (points.some((p) => p.y <= 0))
    return fail("Exponential fit needs every y-value above 0");
  if (distinctXCount(points) < 2)
    return fail("Points need at least 2 different x-values");
  const logPts = points.map((p) => ({ x: p.x, y: Math.log(p.y) }));
  const ls = linearLeastSquares(logPts);
  if (!ls) return fail("Points need at least 2 different x-values");
  const a = Math.exp(ls.intercept);
  const b = Math.exp(ls.slope);
  return {
    ok: true,
    fit: { model: "exponential", a, b, r2: ls.r2 },
    predict: (x) => a * Math.pow(b, x)
  };
}
function fitLogarithmic(points) {
  if (points.length < 2) return fail("Add at least 2 points");
  if (points.some((p) => p.x <= 0))
    return fail("Logarithmic fit needs every x-value above 0");
  if (distinctXCount(points) < 2)
    return fail("Points need at least 2 different x-values");
  const logPts = points.map((p) => ({ x: Math.log(p.x), y: p.y }));
  const ls = linearLeastSquares(logPts);
  if (!ls) return fail("Points need at least 2 different x-values");
  const a = ls.intercept;
  const b = ls.slope;
  return {
    ok: true,
    fit: { model: "logarithmic", a, b, r2: ls.r2 },
    predict: (x) => a + b * Math.log(x)
  };
}

// packages/graph-kit/src/graph-score.ts
function withinTolerance(student, target, tolerance) {
  return Math.abs(student[0] - target[0]) <= tolerance && Math.abs(student[1] - target[1]) <= tolerance;
}
function scorePoints(key, studentPoints) {
  if (key.correctPoints.length === 0) return false;
  if (studentPoints.length < key.correctPoints.length) return false;
  const used = /* @__PURE__ */ new Set();
  for (const target of key.correctPoints) {
    let matched = -1;
    for (let i = 0; i < studentPoints.length; i++) {
      if (used.has(i)) continue;
      if (withinTolerance(studentPoints[i], target, key.tolerance)) {
        matched = i;
        break;
      }
    }
    if (matched === -1) return false;
    used.add(matched);
  }
  return true;
}
function handlesForFamily(family) {
  switch (family) {
    case "quadratic":
    case "absolute":
    case "sqrt":
      return 3;
    case "cubic":
      return 4;
    case "quartic":
      return 5;
    case "linear":
    case "exponential":
    case "logarithmic":
    case "vertical":
      return 2;
    default:
      return 2;
  }
}
function xSpread(points) {
  if (points.length === 0) return 0;
  let min = Infinity;
  let max = -Infinity;
  for (const [x] of points) {
    if (x < min) min = x;
    if (x > max) max = x;
  }
  return max - min;
}
function modelToPredict(model) {
  switch (model.family) {
    case "linear":
      return (x) => model.slope * x + model.intercept;
    case "quadratic":
      return (x) => model.a * x * x + model.b * x + model.c;
    case "cubic":
      return (x) => ((model.a * x + model.b) * x + model.c) * x + model.d;
    case "quartic":
      return (x) => (((model.a * x + model.b) * x + model.c) * x + model.d) * x + model.e;
    case "absolute":
      return (x) => model.a * Math.abs(x - model.h) + model.k;
    case "sqrt":
      return (x) => x >= model.h ? model.a * Math.sqrt(x - model.h) + model.k : NaN;
    case "exponential":
      return (x) => model.a * Math.pow(model.b, x);
    case "logarithmic":
      return (x) => x > 0 ? model.a + model.b * Math.log(x) : NaN;
    case "vertical":
      return null;
  }
}
function pointsOnModel(model, win, count) {
  if (model.family === "vertical") {
    const span = win.yMax - win.yMin || 1;
    return [
      [model.x, win.yMin + span * 0.3],
      [model.x, win.yMin + span * 0.7]
    ];
  }
  const predict = modelToPredict(model);
  let lo = win.xMin;
  const hi = win.xMax;
  if (model.family === "sqrt") lo = Math.max(lo, model.h);
  if (model.family === "logarithmic") lo = Math.max(lo, win.xGridStep / 4);
  const clampX = (x) => Math.min(Math.max(x, lo), hi);
  let xs;
  if (model.family === "absolute") {
    const g = win.xGridStep * 2;
    xs = [clampX(model.h - g), clampX(model.h), clampX(model.h + g)];
  } else if (model.family === "sqrt") {
    const g = win.xGridStep;
    xs = [clampX(model.h), clampX(model.h + g), clampX(model.h + 4 * g)];
  } else {
    const STEPS = 200;
    let firstIn = Infinity;
    let lastIn = -Infinity;
    for (let i = 0; i <= STEPS; i++) {
      const x = lo + (hi - lo) * i / STEPS;
      const y = predict(x);
      if (Number.isFinite(y) && y >= win.yMin && y <= win.yMax) {
        firstIn = Math.min(firstIn, x);
        lastIn = Math.max(lastIn, x);
      }
    }
    const tighten = firstIn < lastIn && lastIn - firstIn >= (hi - lo) * 0.1;
    const sLo = tighten ? firstIn : lo;
    const sHi = tighten ? lastIn : hi;
    const step = win.xGridStep || 1;
    xs = [];
    for (let i = 0; i < count; i++) {
      const raw = sLo + (sHi - sLo) * (i + 1) / (count + 1);
      let x = Math.round(raw / step) * step;
      const prev = xs[xs.length - 1];
      if (prev !== void 0 && x <= prev) x = prev + step;
      xs.push(Math.min(Math.max(x, sLo), sHi));
    }
  }
  const out = [];
  for (const x of xs) {
    const y = predict(x);
    if (Number.isFinite(y)) out.push([x, y]);
  }
  return out;
}
var FIT_EPSILON = 1e-6;
function pointsFit(points, predict) {
  let scale = 1;
  for (const [, y] of points) scale = Math.max(scale, Math.abs(y));
  for (const [x, y] of points) {
    const p = predict(x);
    if (!Number.isFinite(p) || Math.abs(p - y) > FIT_EPSILON * scale) {
      return false;
    }
  }
  return true;
}
function fitAbsolutePoints(points) {
  if (points.length < 3) return null;
  const pts = [...points].sort((p, q) => p[0] - q[0]);
  const [p0, p1, p2] = [pts[0], pts[1], pts[2]];
  if (p0[0] === p1[0] || p1[0] === p2[0]) return null;
  const candidates = [];
  {
    const slopeL = (p1[1] - p0[1]) / (p1[0] - p0[0]);
    const a = -slopeL;
    if (a !== 0) {
      const cL = p0[1] - slopeL * p0[0];
      const cR = p2[1] - a * p2[0];
      const h = (cR - cL) / (slopeL - a);
      candidates.push({ a, h, k: slopeL * h + cL });
    }
  }
  {
    const slopeR = (p2[1] - p1[1]) / (p2[0] - p1[0]);
    const a = slopeR;
    if (a !== 0) {
      const cR = p1[1] - slopeR * p1[0];
      const cL = p0[1] - -a * p0[0];
      const h = (cR - cL) / (-a - slopeR);
      candidates.push({ a, h, k: slopeR * h + cR });
    }
  }
  for (const c of candidates) {
    if (!Number.isFinite(c.a) || !Number.isFinite(c.h) || !Number.isFinite(c.k)) {
      continue;
    }
    if (c.h <= p0[0] + FIT_EPSILON || c.h >= p2[0] - FIT_EPSILON) continue;
    const predict = (x) => c.a * Math.abs(x - c.h) + c.k;
    if (pointsFit(pts, predict)) return c;
  }
  return null;
}
function fitSqrtPoints(points) {
  if (points.length < 3) return null;
  const pts = [...points].sort((p, q) => p[0] - q[0]);
  const [p0, p1, p2] = [pts[0], pts[1], pts[2]];
  if (p0[0] === p1[0] || p1[0] === p2[0]) return null;
  const rising = p0[1] < p1[1] && p1[1] < p2[1];
  const falling = p0[1] > p1[1] && p1[1] > p2[1];
  if (!rising && !falling) return null;
  const g = (h) => {
    const u0 = Math.sqrt(p0[0] - h);
    const u1 = Math.sqrt(p1[0] - h);
    const u2 = Math.sqrt(p2[0] - h);
    return (u0 - u1) * (p0[1] - p2[1]) - (u0 - u2) * (p0[1] - p1[1]);
  };
  const solve = (h) => {
    const u0 = Math.sqrt(p0[0] - h);
    const u1 = Math.sqrt(p1[0] - h);
    if (u0 === u1) return null;
    const a = (p0[1] - p1[1]) / (u0 - u1);
    return { a, h, k: p0[1] - a * u0 };
  };
  const span = Math.max(1, p2[0] - p0[0]);
  let hi = p0[0];
  let lo = p0[0] - span;
  let gHi = g(hi);
  let bracket = null;
  if (Math.abs(gHi) < 1e-12) bracket = [hi, hi];
  for (let i = 0; i < 40 && !bracket; i++) {
    const gLo = g(lo);
    if (gHi === 0 || gLo === 0 || gHi * gLo < 0) {
      bracket = [lo, hi];
      break;
    }
    hi = lo;
    gHi = gLo;
    lo = p0[0] - span * 2 ** (i + 1);
  }
  if (!bracket) return null;
  let [bLo, bHi] = bracket;
  for (let i = 0; i < 80 && bHi - bLo > 1e-12; i++) {
    const mid = (bLo + bHi) / 2;
    if (g(bLo) * g(mid) <= 0) bHi = mid;
    else bLo = mid;
  }
  const c = solve((bLo + bHi) / 2);
  if (!c || !Number.isFinite(c.a) || !Number.isFinite(c.k) || c.a === 0) {
    return null;
  }
  const predict = (x) => x >= c.h ? c.a * Math.sqrt(x - c.h) + c.k : NaN;
  return pointsFit(pts, predict) ? c : null;
}
function fitFunction(family, points) {
  const data = points.map(([x, y]) => ({ x, y }));
  switch (family) {
    case "linear": {
      const out = fitLinear(data);
      if (!out.ok || out.fit.model !== "linear") return null;
      return { family: "linear", slope: out.fit.a, intercept: out.fit.b, predict: out.predict };
    }
    case "quadratic": {
      const out = fitQuadratic(data);
      if (!out.ok || out.fit.model !== "quadratic") return null;
      return { family: "quadratic", a: out.fit.a, b: out.fit.b, c: out.fit.c, predict: out.predict };
    }
    case "cubic": {
      const out = fitCubic(data);
      if (!out.ok || out.fit.model !== "cubic") return null;
      return { family: "cubic", a: out.fit.a, b: out.fit.b, c: out.fit.c, d: out.fit.d, predict: out.predict };
    }
    case "quartic": {
      const out = fitQuartic(data);
      if (!out.ok || out.fit.model !== "quartic") return null;
      return { family: "quartic", a: out.fit.a, b: out.fit.b, c: out.fit.c, d: out.fit.d, e: out.fit.e, predict: out.predict };
    }
    case "absolute": {
      const c = fitAbsolutePoints(points);
      if (!c) return null;
      return {
        family: "absolute",
        ...c,
        predict: (x) => c.a * Math.abs(x - c.h) + c.k
      };
    }
    case "sqrt": {
      const c = fitSqrtPoints(points);
      if (!c) return null;
      return {
        family: "sqrt",
        ...c,
        predict: (x) => x >= c.h ? c.a * Math.sqrt(x - c.h) + c.k : NaN
      };
    }
    case "exponential": {
      const out = fitExponential(data);
      if (!out.ok || out.fit.model !== "exponential") return null;
      return { family: "exponential", a: out.fit.a, b: out.fit.b, predict: out.predict };
    }
    case "logarithmic": {
      const out = fitLogarithmic(data);
      if (!out.ok || out.fit.model !== "logarithmic") return null;
      return { family: "logarithmic", a: out.fit.a, b: out.fit.b, predict: out.predict };
    }
    case "vertical": {
      if (points.length < 2) return null;
      const meanTol = 1e-6 + xSpread(points);
      if (meanTol > 0.5) return null;
      const meanX = points.reduce((s, [x]) => s + x, 0) / points.length;
      return { family: "vertical", x: meanX };
    }
    default:
      return null;
  }
}
function scoreFunction(model, studentPoints) {
  const fitted = fitFunction(model.family, studentPoints);
  if (!fitted) return false;
  switch (model.family) {
    case "linear":
      return fitted.family === "linear" && Math.abs(fitted.slope - model.slope) <= model.slopeTolerance && Math.abs(fitted.intercept - model.intercept) <= model.interceptTolerance;
    case "quadratic":
      return fitted.family === "quadratic" && Math.abs(fitted.a - model.a) <= model.aTolerance && Math.abs(fitted.b - model.b) <= model.bTolerance && Math.abs(fitted.c - model.c) <= model.cTolerance;
    case "cubic":
      return fitted.family === "cubic" && Math.abs(fitted.a - model.a) <= model.aTolerance && Math.abs(fitted.b - model.b) <= model.bTolerance && Math.abs(fitted.c - model.c) <= model.cTolerance && Math.abs(fitted.d - model.d) <= model.dTolerance;
    case "quartic":
      return fitted.family === "quartic" && Math.abs(fitted.a - model.a) <= model.aTolerance && Math.abs(fitted.b - model.b) <= model.bTolerance && Math.abs(fitted.c - model.c) <= model.cTolerance && Math.abs(fitted.d - model.d) <= model.dTolerance && Math.abs(fitted.e - model.e) <= model.eTolerance;
    case "absolute":
    case "sqrt":
      return (fitted.family === "absolute" || fitted.family === "sqrt") && fitted.family === model.family && Math.abs(fitted.a - model.a) <= model.aTolerance && Math.abs(fitted.h - model.h) <= model.hTolerance && Math.abs(fitted.k - model.k) <= model.kTolerance;
    case "exponential":
      return fitted.family === "exponential" && Math.abs(fitted.a - model.a) <= model.aTolerance && Math.abs(fitted.b - model.b) <= model.bTolerance;
    case "logarithmic":
      return fitted.family === "logarithmic" && Math.abs(fitted.a - model.a) <= model.aTolerance && Math.abs(fitted.b - model.b) <= model.bTolerance;
    case "vertical":
      return fitted.family === "vertical" && Math.abs(fitted.x - model.x) <= model.xTolerance;
  }
}
function scoreFunctionSystem(models, studentCurves) {
  const total = models.length;
  const earned = maxBipartiteMatch(
    total,
    studentCurves.length,
    (k, p) => scoreFunction(models[k], studentCurves[p])
  );
  return { correct: total > 0 && earned === total, earned, total };
}
function scoreInequalityParts(key, ans) {
  return {
    boundary: scoreFunction(key.boundary, ans.points),
    side: ans.side === key.shadeSide,
    style: ans.strict === key.strict
  };
}
function scoreInequality(key, ans) {
  const p = scoreInequalityParts(key, ans);
  return p.boundary && p.side && p.style;
}
function maxBipartiteMatch(nKeys, nParts, matches) {
  const matchOf = new Array(nParts).fill(-1);
  const augment = (k, seen) => {
    for (let p = 0; p < nParts; p++) {
      if (seen[p] || !matches(k, p)) continue;
      seen[p] = true;
      const cur = matchOf[p] ?? -1;
      if (cur === -1 || augment(cur, seen)) {
        matchOf[p] = k;
        return true;
      }
    }
    return false;
  };
  let earned = 0;
  for (let k = 0; k < nKeys; k++) {
    if (augment(k, new Array(nParts).fill(false))) earned += 1;
  }
  return earned;
}
function scoreInequalitySystem(keys, parts) {
  const total = keys.length;
  const earned = maxBipartiteMatch(
    total,
    parts.length,
    (k, p) => scoreInequality(keys[k], parts[p])
  );
  return { correct: total > 0 && earned === total, earned, total };
}
var DOMAIN_X_TOLERANCE = 0.25;
function scoreDomainParts(key, ans) {
  let earned = 0;
  let total = 0;
  const side = (bound, style, x, ansStyle) => {
    if (typeof bound !== "number") return;
    total += 2;
    if (typeof x === "number" && Math.abs(x - bound) <= DOMAIN_X_TOLERANCE) earned += 1;
    if ((ansStyle ?? "closed") === (style ?? "closed")) earned += 1;
  };
  side(key.min, key.minStyle, ans.minX, ans.minStyle);
  side(key.max, key.maxStyle, ans.maxX, ans.maxStyle);
  return { earned, total };
}
function scoreDomain(key, ans) {
  const p = scoreDomainParts(key, ans);
  return p.earned === p.total;
}
var DIRECTION_DOT_MIN = 0.99;
function unit(from, to) {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const len = Math.hypot(dx, dy);
  if (len < 1e-9) return null;
  return [dx / len, dy / len];
}
function rayKeyShape(key) {
  const dx = key.through[0] - key.from[0];
  if (Math.abs(dx) > 1e-9) return dx > 0 ? "ray_positive" : "ray_negative";
  return key.through[1] - key.from[1] > 0 ? "ray_positive" : "ray_negative";
}
function canonicalPair(a, b) {
  const aLesser = a[0] !== b[0] ? a[0] < b[0] : a[1] <= b[1];
  return aLesser ? [a, b] : [b, a];
}
var near = (a, b, tolerance) => Math.abs(a[0] - b[0]) <= tolerance && Math.abs(a[1] - b[1]) <= tolerance;
function styleAt(ans, at, tolerance) {
  const [lesser, greater] = [ans.points[0], ans.points[1]];
  if (!lesser || !greater) return null;
  if (ans.shape === "segment") {
    if (near(lesser, at, tolerance)) return ans.endpointStyles[0] ?? null;
    if (near(greater, at, tolerance)) return ans.endpointStyles[1] ?? null;
    return null;
  }
  if (ans.shape === "ray_positive" || ans.shape === "ray_negative") {
    const endpoint = ans.shape === "ray_positive" ? lesser : greater;
    return near(endpoint, at, tolerance) ? ans.endpointStyles[0] ?? null : null;
  }
  return null;
}
function scoreRayParts(key, ans) {
  const [p0, p1] = [ans.points[0], ans.points[1]];
  const shape = ans.shape === rayKeyShape(key);
  let placement = false;
  if (p0 && p1) {
    const endpointHit = near(p0, key.from, key.tolerance) || near(p1, key.from, key.tolerance);
    const u = unit(p0, p1);
    const v = unit(key.from, key.through);
    const collinear = u !== null && v !== null && Math.abs(u[0] * v[0] + u[1] * v[1]) >= DIRECTION_DOT_MIN;
    placement = endpointHit && collinear;
  }
  const style = styleAt(ans, key.from, key.tolerance) === key.fromStyle;
  return { shape, placement, style };
}
function scoreRay(key, ans) {
  const p = scoreRayParts(key, ans);
  return p.shape && p.placement && p.style;
}
function scoreSegmentParts(key, ans) {
  const shape = ans.shape === "segment";
  const [p0, p1] = [ans.points[0], ans.points[1]];
  let positions = 0;
  let styles = 0;
  if (p0 && p1) {
    const s0 = ans.endpointStyles[0] ?? null;
    const s1 = ans.endpointStyles[1] ?? null;
    const assignment = (first, firstStyle, second, secondStyle) => ({
      pos: Number(near(first, key.from, key.tolerance)) + Number(near(second, key.to, key.tolerance)),
      sty: Number(shape && firstStyle === key.endpoints[0]) + Number(shape && secondStyle === key.endpoints[1])
    });
    const straight = assignment(p0, s0, p1, s1);
    const swapped = assignment(p1, s1, p0, s0);
    const best = straight.pos + straight.sty >= swapped.pos + swapped.sty ? straight : swapped;
    positions = best.pos;
    styles = best.sty;
  }
  const earned = Number(shape) + positions + styles;
  return { shape, positions, styles, earned, total: 5 };
}
function scoreSegment(key, ans) {
  const p = scoreSegmentParts(key, ans);
  return p.earned === p.total;
}
function scoreVector(key, points) {
  if (points.length !== 2) return false;
  const [tail, head] = points;
  const dx = head[0] - tail[0];
  const dy = head[1] - tail[1];
  const tol = key.tolerance + 1e-9;
  return Math.abs(dx - key.dx) <= tol && Math.abs(dy - key.dy) <= tol;
}
function pointInPolygon(px, py, verts) {
  let inside = false;
  for (let i = 0, j = verts.length - 1; i < verts.length; j = i++) {
    const [xi, yi] = verts[i];
    const [xj, yj] = verts[j];
    const crosses = yi > py !== yj > py;
    if (crosses && px < (xj - xi) * (py - yi) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}
var OVERLAP_SAMPLES = 100;
function polygonOverlap(a, b) {
  if (a.length < 3 || b.length < 3) return 0;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of [...a, ...b]) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  if (maxX <= minX || maxY <= minY) return 0;
  let both = 0;
  let either = 0;
  for (let i = 0; i < OVERLAP_SAMPLES; i++) {
    const px = minX + (maxX - minX) * (i + 0.5) / OVERLAP_SAMPLES;
    for (let j = 0; j < OVERLAP_SAMPLES; j++) {
      const py = minY + (maxY - minY) * (j + 0.5) / OVERLAP_SAMPLES;
      const inA = pointInPolygon(px, py, a);
      const inB = pointInPolygon(px, py, b);
      if (inA && inB) both += 1;
      if (inA || inB) either += 1;
    }
  }
  return either > 0 ? both / either : 0;
}
function scoreRegion(key, studentPoints) {
  if (studentPoints.length < 3 || key.correctVertices.length < 3) return false;
  return polygonOverlap(studentPoints, key.correctVertices) >= key.minOverlap;
}

// packages/graph-kit/src/number-line-score.ts
function scoreNumberLinePoints(key, studentPoints) {
  if (key.correctPoints.length === 0) return false;
  if (studentPoints.length < key.correctPoints.length) return false;
  const used = /* @__PURE__ */ new Set();
  for (const target of key.correctPoints) {
    let matched = -1;
    for (let i = 0; i < studentPoints.length; i++) {
      if (used.has(i)) continue;
      if (Math.abs(studentPoints[i] - target) <= key.tolerance) {
        matched = i;
        break;
      }
    }
    if (matched === -1) return false;
    used.add(matched);
  }
  return true;
}
function scoreNumberLineInterval(key, student) {
  const k = key.correctInterval;
  return sideMatches(k.min, k.minStyle, student.min, student.minStyle, key.tolerance) && sideMatches(k.max, k.maxStyle, student.max, student.maxStyle, key.tolerance);
}
function sideMatches(keyBound, keyStyle, studentBound, studentStyle, tolerance) {
  const keyHas = keyBound !== void 0;
  const studentHas = studentBound !== void 0;
  if (keyHas !== studentHas) return false;
  if (!keyHas) return true;
  if (Math.abs(studentBound - keyBound) > tolerance) return false;
  return (studentStyle ?? "closed") === (keyStyle ?? "closed");
}

// packages/graph-kit/src/data-plot-score.ts
function frequencyMap(values) {
  const m = /* @__PURE__ */ new Map();
  for (const v of values) {
    const key = Math.round(v * 1e6) / 1e6;
    m.set(key, (m.get(key) ?? 0) + 1);
  }
  return m;
}
function scoreDotplot(data, studentValues) {
  if (data.length === 0) return false;
  const key = frequencyMap(data);
  const student = frequencyMap(studentValues);
  if (student.size !== key.size) return false;
  for (const [value, count] of key) {
    if (student.get(value) !== count) return false;
  }
  return true;
}
function histogramCounts(data, config2) {
  const width = config2.binWidth && config2.binWidth > 0 ? config2.binWidth : config2.tickStep;
  const counts = [];
  const maxBins = 200;
  for (let i = 0, x0 = config2.min; x0 < config2.max - 1e-9 && i < maxBins; i++, x0 += width) {
    const x1 = Math.min(x0 + width, config2.max);
    const isLast = x1 >= config2.max - 1e-9;
    counts.push(
      data.filter(
        (v) => v >= x0 - 1e-9 && (isLast ? v <= x1 + 1e-9 : v < x1 - 1e-9)
      ).length
    );
  }
  return counts;
}
function scoreHistogram(data, config2, studentBins) {
  if (data.length === 0) return false;
  const key = histogramCounts(data, config2);
  if (studentBins.length !== key.length) return false;
  return key.every((c, i) => studentBins[i] === c);
}
function median(sorted) {
  const n = sorted.length;
  const mid = Math.floor(n / 2);
  return n % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
function fiveNumberSummary(data) {
  const s = [...data].sort((a, b) => a - b);
  const n = s.length;
  const mid = Math.floor(n / 2);
  const lower = s.slice(0, mid);
  const upper = n % 2 ? s.slice(mid + 1) : s.slice(mid);
  return {
    min: s[0],
    q1: lower.length ? median(lower) : s[0],
    median: median(s),
    q3: upper.length ? median(upper) : s[n - 1],
    max: s[n - 1]
  };
}
function scoreBoxplot(data, tolerance, student) {
  if (data.length === 0) return false;
  const key = fiveNumberSummary(data);
  const close2 = (a, b) => Math.abs(a - b) <= tolerance;
  return close2(student.min, key.min) && close2(student.q1, key.q1) && close2(student.median, key.median) && close2(student.q3, key.q3) && close2(student.max, key.max);
}

// packages/graph-kit/src/formula.ts
var DEFAULT_TOL = 0.1;
function preprocess(raw) {
  return raw.replace(/[·×]/g, "*").replace(/−/g, "-").replace(/≥/g, ">=").replace(/≤/g, "<=").replace(/²/g, "^2").replace(/³/g, "^3").replace(/⁴/g, "^4").replace(/√/g, "sqrt").trim();
}
var round62 = (n) => Math.round(n * 1e6) / 1e6;
var POINT_RE = /\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/g;
function parsePointList(raw) {
  const s = preprocess(raw);
  const points = [];
  let m;
  POINT_RE.lastIndex = 0;
  while ((m = POINT_RE.exec(s)) !== null) {
    points.push([Number(m[1]), Number(m[2])]);
  }
  const leftover = s.replace(POINT_RE, "").replace(/[,\s]/g, "");
  if (points.length === 0 || leftover !== "") return null;
  return points;
}
function compileSides(lhs, rhs) {
  const gl = compileFunction(lhs);
  const gr = compileFunction(rhs);
  if (!gl || !gr) return null;
  return (x, y) => gl(x, { y }) - gr(x, { y });
}
function sample(fn, xs) {
  const pts = [];
  for (const x of xs) {
    const y = fn(x);
    if (Number.isFinite(y)) pts.push({ x, y });
  }
  return pts;
}
function residualOk(fn, out, pts) {
  if (!out.ok) return false;
  let scale = 1;
  for (const p of pts) scale = Math.max(scale, Math.abs(p.y));
  for (const p of pts) {
    if (Math.abs(out.predict(p.x) - fn(p.x)) > 1e-6 * scale) return false;
  }
  return true;
}
function withMidpoints(fn, pts) {
  const mids = [];
  for (let i = 1; i < pts.length; i++) {
    mids.push(((pts[i - 1]?.x ?? 0) + (pts[i]?.x ?? 0)) / 2);
  }
  return [...pts, ...sample(fn, mids)];
}
function detectFamily(fn) {
  let pts = sample(fn, SAMPLE_XS);
  if (pts.length < 4) pts = sample(fn, POSITIVE_XS);
  if (pts.length < 4) return null;
  const vpts = withMidpoints(fn, pts);
  const linear = fitLinear(pts);
  if (residualOk(fn, linear, vpts) && linear.ok && linear.fit.model === "linear") {
    return {
      family: "linear",
      slope: round62(linear.fit.a),
      intercept: round62(linear.fit.b),
      slopeTolerance: DEFAULT_TOL,
      interceptTolerance: DEFAULT_TOL
    };
  }
  const quad = fitQuadratic(pts);
  if (residualOk(fn, quad, vpts) && quad.ok && quad.fit.model === "quadratic") {
    return {
      family: "quadratic",
      a: round62(quad.fit.a),
      b: round62(quad.fit.b),
      c: round62(quad.fit.c),
      aTolerance: DEFAULT_TOL,
      bTolerance: DEFAULT_TOL,
      cTolerance: DEFAULT_TOL
    };
  }
  const cubic = fitCubic(pts);
  if (residualOk(fn, cubic, vpts) && cubic.ok && cubic.fit.model === "cubic") {
    return {
      family: "cubic",
      a: round62(cubic.fit.a),
      b: round62(cubic.fit.b),
      c: round62(cubic.fit.c),
      d: round62(cubic.fit.d),
      aTolerance: DEFAULT_TOL,
      bTolerance: DEFAULT_TOL,
      cTolerance: DEFAULT_TOL,
      dTolerance: DEFAULT_TOL
    };
  }
  const quartic = fitQuartic(pts);
  if (residualOk(fn, quartic, vpts) && quartic.ok && quartic.fit.model === "quartic") {
    return {
      family: "quartic",
      a: round62(quartic.fit.a),
      b: round62(quartic.fit.b),
      c: round62(quartic.fit.c),
      d: round62(quartic.fit.d),
      e: round62(quartic.fit.e),
      aTolerance: DEFAULT_TOL,
      bTolerance: DEFAULT_TOL,
      cTolerance: DEFAULT_TOL,
      dTolerance: DEFAULT_TOL,
      eTolerance: DEFAULT_TOL
    };
  }
  const spreadThree = (list) => {
    const mid = list[Math.floor(list.length / 2)];
    return [
      [list[0].x, list[0].y],
      [mid.x, mid.y],
      [list[list.length - 1].x, list[list.length - 1].y]
    ];
  };
  const geometricOk = (fitted) => {
    if (!fitted) return false;
    let scale = 1;
    for (const p of vpts) scale = Math.max(scale, Math.abs(p.y));
    for (const p of vpts) {
      const v = fitted.predict(p.x);
      if (!Number.isFinite(v) || Math.abs(v - fn(p.x)) > 1e-6 * scale) {
        return false;
      }
    }
    return true;
  };
  const absFit = fitFunction("absolute", spreadThree(pts));
  if (absFit && absFit.family === "absolute" && geometricOk(absFit)) {
    return {
      family: "absolute",
      a: round62(absFit.a),
      h: round62(absFit.h),
      k: round62(absFit.k),
      aTolerance: DEFAULT_TOL,
      hTolerance: DEFAULT_TOL,
      kTolerance: DEFAULT_TOL
    };
  }
  const sqrtFit = fitFunction("sqrt", spreadThree(pts));
  if (sqrtFit && sqrtFit.family === "sqrt" && geometricOk(sqrtFit)) {
    return {
      family: "sqrt",
      a: round62(sqrtFit.a),
      h: round62(sqrtFit.h),
      k: round62(sqrtFit.k),
      aTolerance: DEFAULT_TOL,
      hTolerance: DEFAULT_TOL,
      kTolerance: DEFAULT_TOL
    };
  }
  const exp = fitExponential(pts);
  if (residualOk(fn, exp, vpts) && exp.ok && exp.fit.model === "exponential") {
    return {
      family: "exponential",
      a: round62(exp.fit.a),
      b: round62(exp.fit.b),
      aTolerance: DEFAULT_TOL,
      bTolerance: DEFAULT_TOL
    };
  }
  const logPts = sample(fn, POSITIVE_XS);
  if (logPts.length >= 4) {
    const log = fitLogarithmic(logPts);
    if (residualOk(fn, log, withMidpoints(fn, logPts)) && log.ok && log.fit.model === "logarithmic") {
      return {
        family: "logarithmic",
        a: round62(log.fit.a),
        b: round62(log.fit.b),
        aTolerance: DEFAULT_TOL,
        bTolerance: DEFAULT_TOL
      };
    }
  }
  return null;
}
var UNSUPPORTED_MSG = "Supported answer curves: linear, quadratic, cubic, quartic, absolute value, square root, exponential, logarithmic, and vertical lines. For anything else, use a Display graph \u2014 it can plot any formula.";
function parseGraphFormula(raw) {
  const pre = preprocess(raw);
  if (!pre) return { kind: "error", message: "Type an equation, like y = 2x + 3" };
  if (pre.startsWith("(")) {
    const points = parsePointList(pre);
    if (points) return { kind: "points", points };
  }
  const { rest, domain } = extractDomain(pre);
  const ineq = /(<=|>=|<|>)/.exec(rest);
  if (ineq) {
    const op = ineq[1];
    const lhs = rest.slice(0, ineq.index).trim();
    const rhs = rest.slice(ineq.index + op.length).trim();
    if (/[<>]/.test(lhs) || /[<>]/.test(rhs)) {
      return { kind: "error", message: "Use a single inequality, like y > 2x + 1" };
    }
    const g = compileSides(lhs, rhs);
    if (!g) return { kind: "error", message: "That inequality can't be read" };
    const solved2 = solveForY(g);
    const strict = op === "<" || op === ">";
    const cmp = op;
    if (solved2.kind === "vertical") {
      return {
        kind: "inequality",
        boundary: { family: "vertical", x: solved2.x, xTolerance: DEFAULT_TOL },
        strict,
        side: verticalSide(g, solved2.x, cmp),
        ...domain && { domain }
      };
    }
    if (solved2.kind === "error") return { kind: "error", message: solved2.message };
    const model2 = detectFamily(solved2.fn);
    if (!model2) return { kind: "error", message: UNSUPPORTED_MSG };
    return {
      kind: "inequality",
      boundary: model2,
      strict,
      side: curveSide(g, solved2.fn, cmp),
      ...domain && { domain }
    };
  }
  const eq = rest.indexOf("=");
  let solved;
  if (eq !== -1) {
    const g = compileSides(rest.slice(0, eq).trim(), rest.slice(eq + 1).trim());
    if (!g) return { kind: "error", message: "That equation can't be read" };
    solved = solveForY(g);
  } else {
    const fn = compileFunction(rest);
    if (!fn) return { kind: "error", message: "That expression can't be read" };
    solved = { kind: "fn", fn: (x) => fn(x) };
  }
  if (solved.kind === "vertical") {
    return {
      kind: "function",
      model: { family: "vertical", x: solved.x, xTolerance: DEFAULT_TOL },
      ...domain && { domain }
    };
  }
  if (solved.kind === "error") return { kind: "error", message: solved.message };
  const model = detectFamily(solved.fn);
  if (!model) return { kind: "error", message: UNSUPPORTED_MSG };
  return { kind: "function", model, ...domain && { domain } };
}
function parseRaySegment(raw) {
  const text = preprocess(raw);
  const m = /^(ray|segment)\b(.*)$/i.exec(text);
  if (!m) {
    return { kind: "error", message: 'Start with "ray" or "segment", like ray (1, 2) through (3, 4)' };
  }
  const isRay = (m[1] ?? "").toLowerCase() === "ray";
  const rest = m[2] ?? "";
  const styles = (rest.match(/\b(open|closed)\b/gi) ?? []).map(
    (w) => w.toLowerCase()
  );
  const points = parsePointList(rest.replace(/\b(through|to|open|closed)\b/gi, " "));
  if (!points || points.length !== 2) {
    return {
      kind: "error",
      message: isRay ? "A ray needs two points, like ray (1, 2) through (3, 4)" : "A segment needs two endpoints, like segment (1, 2) to (3, 4)"
    };
  }
  const [a, b] = points;
  if (a[0] === b[0] && a[1] === b[1]) {
    return { kind: "error", message: "The two points must be different" };
  }
  if (isRay) {
    return { kind: "ray", from: a, through: b, fromStyle: styles[0] ?? "closed" };
  }
  return {
    kind: "segment",
    from: a,
    to: b,
    endpoints: [styles[0] ?? "closed", styles[1] ?? "closed"]
  };
}
function parseVector(raw) {
  const text = preprocess(raw);
  const m = /^vector\b(.*)$/i.exec(text);
  const usage = "A vector is its two components, like vector 3, 2 (3 right, 2 up)";
  if (!m) return { kind: "error", message: usage };
  const rest = (m[1] ?? "").trim();
  if (rest.includes("(") || rest.includes(")")) {
    return { kind: "error", message: `${usage}, with no brackets` };
  }
  const pts = parsePointList(`(${rest})`);
  if (!pts || pts.length !== 1) return { kind: "error", message: usage };
  const [dx, dy] = pts[0];
  if (dx === 0 && dy === 0) {
    return { kind: "error", message: "A vector cannot be 0, 0 (there is nothing to draw)" };
  }
  return { kind: "vector", dx, dy };
}

// packages/graph-kit/src/mistakes.ts
var DRAWN_NOT_WRITTEN_MATCH = "drawn-not-written";
var WRITTEN_NOT_DRAWN_MATCH = "written-not-drawn";
function toLinearAnswer(ans) {
  const a = ans.points[0] ?? [0, 0];
  const b = ans.points[1] ?? [0, 0];
  const [lesser, greater] = canonicalPair(a, b);
  return {
    points: [lesser, greater],
    shape: ans.shape ?? null,
    endpointStyles: ans.endpointStyles ?? []
  };
}
var MODEL_SAMPLE_WINDOW = {
  xMin: -10,
  xMax: 10,
  yMin: -10,
  yMax: 10,
  xGridStep: 1,
  yGridStep: 1
};
function modelStatesModel(expected, actual) {
  const sampled = pointsOnModel(
    actual,
    MODEL_SAMPLE_WINDOW,
    handlesForFamily(actual.family)
  );
  return sampled.length >= handlesForFamily(expected.family) && scoreFunction(expected, sampled);
}
function withKeyTolerances(model, keyModel) {
  if (!keyModel || keyModel.family !== model.family) return model;
  const tolerances = Object.fromEntries(
    Object.entries(keyModel).filter(([k]) => k.endsWith("Tolerance"))
  );
  return { ...model, ...tolerances };
}
function compileMistakeMatchers(matches, ctx) {
  return matches.map((raw, index) => {
    const never = { index, test: () => false };
    if (typeof raw !== "string" || raw.trim() === "") return never;
    if (ctx.interactionType === "plot_point") {
      const points = parsePointList(raw);
      if (!points || points.length === 0) return never;
      const key = {
        correctPoints: points,
        tolerance: ctx.pointTolerance ?? 0.1
      };
      return { index, test: (ans) => scorePoints(key, ans.points) };
    }
    if (ctx.interactionType === "plot_vector") {
      const v = parseVector(raw);
      if (v.kind !== "vector") return never;
      const key = { dx: v.dx, dy: v.dy, tolerance: ctx.pointTolerance ?? 0.1 };
      return { index, test: (ans) => scoreVector(key, ans.points) };
    }
    const parsed = parseGraphFormula(raw);
    if (ctx.interactionType === "plot_function") {
      if (parsed.kind !== "function") return never;
      const model = withKeyTolerances(parsed.model, ctx.keyModel);
      return { index, test: (ans) => scoreFunction(model, ans.points) };
    }
    if (ctx.interactionType === "plot_ray" || ctx.interactionType === "plot_segment") {
      const parsed2 = parseRaySegment(raw);
      if (parsed2.kind === "ray") {
        const key = {
          from: parsed2.from,
          through: parsed2.through,
          fromStyle: parsed2.fromStyle,
          tolerance: ctx.pointTolerance ?? 0.25
        };
        return { index, test: (ans) => scoreRay(key, toLinearAnswer(ans)) };
      }
      if (parsed2.kind === "segment") {
        const key = {
          from: parsed2.from,
          to: parsed2.to,
          endpoints: parsed2.endpoints,
          tolerance: ctx.pointTolerance ?? 0.25
        };
        return { index, test: (ans) => scoreSegment(key, toLinearAnswer(ans)) };
      }
      return never;
    }
    if (ctx.interactionType === "transform_curve") {
      const key = ctx.keyModel;
      const reserved = raw.trim().toLowerCase();
      if (reserved === DRAWN_NOT_WRITTEN_MATCH) {
        return {
          index,
          test: (ans) => {
            if (!key) return false;
            const dragOk = ans.dragged === true && scoreFunction(key, ans.points);
            const typeOk = ans.typedModel != null && modelStatesModel(key, ans.typedModel);
            return dragOk && !typeOk;
          }
        };
      }
      if (reserved === WRITTEN_NOT_DRAWN_MATCH) {
        return {
          index,
          test: (ans) => {
            if (!key) return false;
            const dragOk = ans.dragged === true && scoreFunction(key, ans.points);
            const typeOk = ans.typedModel != null && modelStatesModel(key, ans.typedModel);
            return typeOk && !dragOk;
          }
        };
      }
      if (parsed.kind !== "function") return never;
      const model = withKeyTolerances(parsed.model, ctx.keyModel);
      return {
        index,
        test: (ans) => ans.dragged === true && scoreFunction(model, ans.points) || ans.typedModel != null && modelStatesModel(model, ans.typedModel)
      };
    }
    if (ctx.interactionType === "graph_inequality") {
      if (parsed.kind === "inequality") {
        const boundary = withKeyTolerances(parsed.boundary, ctx.keyModel);
        return {
          index,
          test: (ans) => scoreFunction(boundary, ans.points) && ans.strict === parsed.strict && ans.side === parsed.side
        };
      }
      if (parsed.kind === "function") {
        const model = withKeyTolerances(parsed.model, ctx.keyModel);
        return { index, test: (ans) => scoreFunction(model, ans.points) };
      }
      return never;
    }
    return never;
  });
}
function matchAuthoredMistake(matchers, ans) {
  for (const m of matchers) {
    if (m.test(ans)) return m.index;
  }
  return null;
}

// packages/viewer/src/server/grading/guards.ts
var MAX_EXPRESSION_LENGTH = 256;
var MAX_TOKENIZED_LENGTH = MAX_EXPRESSION_LENGTH * 2;
var MAX_EXPONENT_OPERATORS = 24;
var EXPONENT_TOWER_RE = /\^[^+\-*/(),\s]*\^/;
var MAX_OPERATORS = 64;
var MAX_NESTING_DEPTH = 16;
var IMPLICIT_PRODUCT_RE = /[A-Za-z0-9.)]\s+(?=[A-Za-z0-9.(])|[0-9.](?=[A-Za-z(])|\)(?=[A-Za-z0-9.(])/g;
function checkExpressionSafety(expression, opts = {}) {
  if (expression.length > (opts.maxLength ?? MAX_EXPRESSION_LENGTH)) {
    return { ok: false, reason: "too_long" };
  }
  if (opts.lengthAndBalanceOnly) {
    let d = 0;
    for (const ch of expression) {
      if (ch === "(" || ch === "[" || ch === "{") d += 1;
      else if (ch === ")" || ch === "]" || ch === "}") {
        d -= 1;
        if (d < 0) return { ok: false, reason: "unbalanced" };
      }
    }
    return d === 0 ? { ok: true } : { ok: false, reason: "unbalanced" };
  }
  if (EXPONENT_TOWER_RE.test(expression)) {
    return { ok: false, reason: "exponent_tower" };
  }
  let exponents = 0;
  let operators = 0;
  let depth = 0;
  let maxDepth = 0;
  for (let i = 0; i < expression.length; i++) {
    const ch = expression[i];
    switch (ch) {
      case "^":
        exponents += 1;
        operators += 1;
        break;
      case "*":
      case "/":
      case "+":
      case "-":
        operators += 1;
        break;
      case "(":
      case "[":
      case "{":
        depth += 1;
        if (depth > maxDepth) maxDepth = depth;
        break;
      case ")":
      case "]":
      case "}":
        depth -= 1;
        if (depth < 0) return { ok: false, reason: "unbalanced" };
        break;
      default:
        break;
    }
  }
  if (depth !== 0) return { ok: false, reason: "unbalanced" };
  if (opts.countImplicitProducts) {
    operators += (expression.match(IMPLICIT_PRODUCT_RE) ?? []).length;
  }
  if (exponents > MAX_EXPONENT_OPERATORS) {
    return { ok: false, reason: "too_many_exponents" };
  }
  if (operators > MAX_OPERATORS) {
    return { ok: false, reason: "too_many_operators" };
  }
  if (maxDepth > MAX_NESTING_DEPTH) {
    return { ok: false, reason: "too_deeply_nested" };
  }
  return { ok: true };
}

// packages/viewer/src/server/grading/numeric.ts
var DECIMAL_RE = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;
var FRACTION_RE = /^([+-]?(?:\d+\.?\d*|\.\d+))\/((?:\d+\.?\d*|\.\d+))$/;
var MIXED_RE = /^([+-]?)(\d+) +(\d+)\/(\d+)$/;
function parseNumericValue(raw) {
  let s = raw.trim();
  if (s.charAt(0) === "$") s = s.slice(1).trim();
  s = s.replace(/,/g, "");
  if (s.length === 0) return null;
  const mixed = MIXED_RE.exec(s);
  if (mixed) {
    const sign2 = mixed[1] === "-" ? -1 : 1;
    const whole = Number(mixed[2]);
    const num2 = Number(mixed[3]);
    const den = Number(mixed[4]);
    if (den === 0) return null;
    return sign2 * (whole + num2 / den);
  }
  const frac = FRACTION_RE.exec(s);
  if (frac) {
    const num2 = Number(frac[1]);
    const den = Number(frac[2]);
    if (den === 0) return null;
    return num2 / den;
  }
  if (DECIMAL_RE.test(s)) {
    const n = Number(s);
    return isFinite(n) ? n : null;
  }
  return null;
}
function coerceTolerance(tolerance) {
  if (tolerance === void 0) return 0;
  return isFinite(tolerance) && tolerance >= 0 ? tolerance : 0;
}
function numericallyClose(a, b, tolerance) {
  return Math.abs(a - b) <= tolerance + 1e-9;
}

// packages/viewer/src/server/grading/units.ts
var MAX_SPLIT_LENGTH = 200;
function splitUnitEntry(raw) {
  const s = raw.trim();
  if (s.length === 0 || s.length > MAX_SPLIT_LENGTH) return null;
  for (let i = s.length; i >= 1; i--) {
    const value = parseNumericValue(s.slice(0, i));
    if (value !== null) {
      const unit2 = s.slice(i).trim();
      return { value, unit: unit2.length > 0 ? unit2 : null };
    }
  }
  return null;
}
function normalizeUnit(raw) {
  return raw.trim().toLowerCase().replace(/·/g, "*").replace(/\s+/g, " ").replace(/\s*([/*^])\s*/g, "$1");
}
function foldSuperscriptGlyphs(value) {
  return value.replace(/²/g, "^2").replace(/³/g, "^3");
}
function canonicalUnit(raw) {
  return normalizeUnit(foldSuperscriptGlyphs(raw)).replace(
    /([a-z])([23])(?![0-9a-z])/g,
    "$1^$2"
  );
}
function unitAccepted(studentUnit, unit2, acceptableUnits) {
  const needle = canonicalUnit(studentUnit);
  if (needle === canonicalUnit(unit2)) return true;
  for (const alt of acceptableUnits ?? []) {
    if (needle === canonicalUnit(alt)) return true;
  }
  return false;
}
var UNIT_MISSING_MATCH = "unit-missing";
var UNIT_WRONG_MATCH = "unit-wrong";
function isReservedUnitMatch(match) {
  const m = match.trim().toLowerCase();
  return m === UNIT_MISSING_MATCH || m === UNIT_WRONG_MATCH;
}

// packages/viewer/src/server/grading/normalize.ts
var LOOKALIKES = /* @__PURE__ */ new Map([
  // ---- dashes: the case that motivated the ruling -------------------------
  ["\u2212", "-"],
  // MINUS SIGN — what a math keyboard/MathLive emits
  ["\u2013", "-"],
  // EN DASH — Docs/Word autocorrect on "3 - 4"
  ["\u2014", "-"],
  // EM DASH — same autocorrect, longer
  ["\u2010", "-"],
  // HYPHEN
  ["\u2011", "-"],
  // NON-BREAKING HYPHEN
  ["\uFE63", "-"],
  // SMALL HYPHEN-MINUS
  ["\uFF0D", "-"],
  // FULLWIDTH HYPHEN-MINUS
  // ---- quotes: paste-from-Docs, and iOS/Android smart punctuation ---------
  ["\u2018", "'"],
  // LEFT SINGLE QUOTATION MARK
  ["\u2019", "'"],
  // RIGHT SINGLE QUOTATION MARK (also the apostrophe)
  ["\u201B", "'"],
  ["\u2032", "'"],
  // PRIME — "f'(x)" typed as a prime
  ["\u201C", '"'],
  // LEFT DOUBLE QUOTATION MARK
  ["\u201D", '"'],
  // RIGHT DOUBLE QUOTATION MARK
  ["\u2033", '"'],
  // DOUBLE PRIME
  // ---- spaces: invisible, and the most maddening to debug -----------------
  ["\xA0", " "],
  // NO-BREAK SPACE — pasted HTML, and Word's "3 000"
  ["\u2007", " "],
  // FIGURE SPACE
  ["\u202F", " "],
  // NARROW NO-BREAK SPACE
  ["\u2009", " "],
  // THIN SPACE
  ["\uFEFF", ""],
  // ZERO WIDTH NO-BREAK SPACE (BOM) — delete, not space
  ["\u200B", ""]
  // ZERO WIDTH SPACE — delete
]);
var LOOKALIKE_RE = new RegExp(
  `[${[...LOOKALIKES.keys()].join("")}]`,
  "g"
);
function normalizeLookalikes(value) {
  if (!LOOKALIKE_RE.test(value)) {
    LOOKALIKE_RE.lastIndex = 0;
    return value;
  }
  LOOKALIKE_RE.lastIndex = 0;
  return value.replace(LOOKALIKE_RE, (ch) => LOOKALIKES.get(ch) ?? ch);
}
function trimValue(value) {
  return value.replace(/^\s+|\s+$/g, "");
}
function prepareStudentValue(value) {
  return trimValue(normalizeLookalikes(value));
}
function prepareKeyValue(value) {
  return normalizeLookalikes(value);
}

// packages/viewer/src/server/grading/blanks.ts
function sameWords(a, b) {
  return a.toLowerCase() === b.toLowerCase();
}
function scoreText(student, key) {
  const fold = (v) => {
    const f = foldSuperscriptGlyphs(v);
    return key.caseSensitive ? f : f.toLowerCase();
  };
  const folded = fold(student);
  for (const entry of key.answers) {
    if (fold(prepareKeyValue(entry)) === folded) return true;
  }
  return false;
}
function scoreNumeric(student, key) {
  if (key.unit !== void 0) {
    const split = splitUnitEntry(student);
    if (split !== null) {
      if (split.unit !== null && unitAccepted(split.unit, key.unit, key.acceptableUnits) && valueMatchesKey(split.value, key)) {
        return true;
      }
      return false;
    }
    for (const entry of key.answers) {
      if (sameWords(prepareKeyValue(entry), student)) return true;
    }
    return false;
  }
  const studentValue = parseNumericValue(student);
  const tolerance = coerceTolerance(key.tolerance);
  for (const entry of key.answers) {
    const prepared = prepareKeyValue(entry);
    const entryValue = parseNumericValue(prepared);
    if (entryValue !== null && studentValue !== null) {
      if (numericallyClose(studentValue, entryValue, tolerance)) return true;
    } else if (sameWords(prepared, student)) {
      return true;
    }
  }
  return false;
}
function valueMatchesKey(value, key) {
  const tolerance = coerceTolerance(key.tolerance);
  for (const entry of key.answers) {
    const entryValue = parseNumericValue(prepareKeyValue(entry));
    if (entryValue !== null && numericallyClose(value, entryValue, tolerance)) {
      return true;
    }
  }
  return false;
}
function boundedMathValue(student) {
  const folded = foldSuperscriptGlyphs(student);
  if (!checkExpressionSafety(folded, { lengthAndBalanceOnly: true }).ok) return null;
  const tokenized = tokenizeMath(folded);
  if (!tokenized) return null;
  if (!checkExpressionSafety(tokenized, {
    maxLength: MAX_TOKENIZED_LENGTH,
    countImplicitProducts: true
  }).ok) {
    return null;
  }
  return tokenized;
}
var prepareMathEntry = (entry) => foldSuperscriptGlyphs(prepareKeyValue(entry));
function valueMatchesMathKey(tokenized, key) {
  const tolerance = coerceTolerance(key.tolerance);
  for (const entry of key.answers) {
    const prepared = prepareMathEntry(entry);
    if (prepared && mathEquivalent(tokenized, prepared, { tolerance })) return true;
  }
  return false;
}
function scoreMath(student, key) {
  const tokenized = boundedMathValue(student);
  if (tokenized === null) return false;
  const tolerance = coerceTolerance(key.tolerance);
  const mode2 = key.equivalence === "form" ? "form" : "value";
  for (const entry of key.answers) {
    const prepared = prepareMathEntry(entry);
    if (prepared && mathEquivalent(tokenized, prepared, { mode: mode2, tolerance })) {
      return true;
    }
  }
  return false;
}
function scoreBlank(raw, key) {
  const student = prepareStudentValue(raw);
  if (student === "") return null;
  switch (key.answerType) {
    case "numeric":
      return scoreNumeric(student, key);
    case "math":
      return scoreMath(student, key);
    default:
      return scoreText(student, key);
  }
}
function groupBlanks(keys) {
  const groups = [];
  for (const key of keys) {
    const current = groups[groups.length - 1];
    if (current && key.interchangeableWithPrevious) {
      current.push(key);
    } else {
      groups.push([key]);
    }
  }
  return groups;
}
function scoreBlankGroup(group, rawValues) {
  const n = group.length;
  const students = group.map(
    (_, i) => prepareStudentValue(rawValues[i] ?? "")
  );
  const slotToValue = new Array(n).fill(-1);
  const canFill = (valueIndex, slotIndex) => {
    const value = students[valueIndex];
    const slot = group[slotIndex];
    if (!value || !slot) return false;
    return scoreBlank(value, slot) === true;
  };
  const augment = (valueIndex, seen) => {
    for (let s = 0; s < n; s++) {
      if (seen[s] || !canFill(valueIndex, s)) continue;
      seen[s] = true;
      const occupant = slotToValue[s];
      if (occupant === void 0) continue;
      if (occupant === -1 || augment(occupant, seen)) {
        slotToValue[s] = valueIndex;
        return true;
      }
    }
    return false;
  };
  for (let v = 0; v < n; v++) {
    if (!students[v]) continue;
    augment(v, new Array(n).fill(false));
  }
  const matched = new Array(n).fill(false);
  for (const valueIndex of slotToValue) {
    if (valueIndex >= 0) matched[valueIndex] = true;
  }
  return group.map((_, i) => {
    const value = students[i] ?? "";
    return value === "" ? null : matched[i] === true;
  });
}
function matchMistakeEntry(raw, key) {
  const prepared = prepareStudentValue(raw);
  const needle = prepared.toLowerCase();
  if (needle === "") return null;
  if (key.answerType === "math") return matchMathMistake(prepared, key);
  if (key.answerType === "numeric" && key.unit !== void 0) {
    const split = splitUnitEntry(prepared);
    if (split !== null) {
      const valueOk = valueMatchesKey(split.value, key);
      for (const entry of key.mistakeFeedback) {
        const m = entry.match.trim().toLowerCase();
        if (m === UNIT_MISSING_MATCH && valueOk && split.unit === null) {
          return entry;
        }
        if (m === UNIT_WRONG_MATCH && valueOk && split.unit !== null && !unitAccepted(split.unit, key.unit, key.acceptableUnits)) {
          return entry;
        }
      }
      const tolerance = coerceTolerance(key.tolerance);
      for (const sameUnit of [normalizeUnit, canonicalUnit]) {
        for (const entry of key.mistakeFeedback) {
          if (isReservedUnitMatch(entry.match)) continue;
          const matchSplit = splitUnitEntry(prepareKeyValue(entry.match));
          if (matchSplit === null) continue;
          if (!numericallyClose(split.value, matchSplit.value, tolerance)) {
            continue;
          }
          if (matchSplit.unit !== null && (split.unit === null || sameUnit(split.unit) !== sameUnit(matchSplit.unit))) {
            continue;
          }
          return entry;
        }
      }
    }
    for (const entry of key.mistakeFeedback) {
      if (isReservedUnitMatch(entry.match)) continue;
      const match = trimValue(prepareKeyValue(entry.match)).toLowerCase();
      if (foldSuperscriptGlyphs(match) === foldSuperscriptGlyphs(needle)) {
        return entry;
      }
    }
    return null;
  }
  if (key.answerType === "numeric") {
    const studentValue = parseNumericValue(prepared);
    if (studentValue !== null) {
      const tolerance = coerceTolerance(key.tolerance);
      for (const entry of key.mistakeFeedback) {
        const entryValue = parseNumericValue(prepareKeyValue(entry.match));
        if (entryValue !== null && numericallyClose(studentValue, entryValue, tolerance)) {
          return entry;
        }
      }
    }
  }
  const foldedNeedle = foldSuperscriptGlyphs(needle);
  for (const entry of key.mistakeFeedback) {
    const match = trimValue(prepareKeyValue(entry.match)).toLowerCase();
    if (foldSuperscriptGlyphs(match) === foldedNeedle) {
      return entry;
    }
  }
  return null;
}
var FORM_WRONG_MATCH = "form-wrong";
var FORM_WRONG_LINE = "That's equal to the answer, but it isn't in the form the question asks for.";
var isFormWrongMatch = (match) => match.trim().toLowerCase() === FORM_WRONG_MATCH;
function matchMathMistake(prepared, key) {
  const tokenized = boundedMathValue(prepared);
  if (tokenized === null) return null;
  const mode2 = key.equivalence === "form" ? "form" : "value";
  const tolerance = coerceTolerance(key.tolerance);
  const foldedNeedle = foldSuperscriptGlyphs(prepared.toLowerCase());
  for (const entry of key.mistakeFeedback) {
    if (isFormWrongMatch(entry.match)) continue;
    const match = prepareMathEntry(entry.match);
    if (match && mathEquivalent(tokenized, match, { mode: mode2, tolerance })) return entry;
    if (foldSuperscriptGlyphs(trimValue(prepareKeyValue(entry.match)).toLowerCase()) === foldedNeedle) {
      return entry;
    }
  }
  return null;
}
function selectBlankOutcome(raw, key, verdict, group = [key], hints = true) {
  if (verdict !== false) return {};
  const mistake = matchMistakeEntry(raw, key);
  let misconceptionId = mistake?.misconceptionId;
  if (mistake && mistake.feedback.length > 0) {
    return { feedback: mistake.feedback, ...misconceptionId ? { misconceptionId } : {} };
  }
  let wrongForm = false;
  if (key.answerType === "math" && key.equivalence === "form") {
    const tokenized = boundedMathValue(prepareStudentValue(raw));
    wrongForm = tokenized !== null && group.some((slot) => slot.answerType === "math" && valueMatchesMathKey(tokenized, slot)) && !group.some(
      (slot) => slot.answerType === "math" && slot.equivalence === "form" && scoreMath(tokenized, slot)
    );
  }
  if (wrongForm) {
    const formWrong = key.mistakeFeedback.find((m) => isFormWrongMatch(m.match));
    if (formWrong) {
      misconceptionId ??= formWrong.misconceptionId;
      if (formWrong.feedback.length > 0) {
        return { feedback: formWrong.feedback, ...misconceptionId ? { misconceptionId } : {} };
      }
    }
  }
  const mis = misconceptionId ? { misconceptionId } : {};
  if (hints && key.hint) return { feedback: key.hint, ...mis };
  if (wrongForm) {
    return { feedback: [{ type: "text", text: FORM_WRONG_LINE }], ...mis };
  }
  return mis;
}

// packages/viewer/src/server/grading/choices.ts
function scoreMultipleChoice(selected, correctIds) {
  if (selected.length === 0) return null;
  if (selected.length !== correctIds.length) return false;
  for (const id of correctIds) {
    if (selected.indexOf(id) === -1) return false;
  }
  return true;
}
function selectChoiceFeedback(selected, choices) {
  const out = /* @__PURE__ */ new Map();
  for (const choice of choices) {
    if (!choice.feedback) continue;
    if (selected.indexOf(choice.id) === -1) continue;
    out.set(choice.id, choice.feedback);
  }
  return out;
}
function selectChoiceMisconceptions(selected, choices) {
  const out = [];
  for (const choice of choices) {
    if (choice.correct === true) continue;
    if (!choice.misconceptionId) continue;
    if (selected.indexOf(choice.id) === -1) continue;
    out.push(choice.misconceptionId);
  }
  return out;
}
function scoreMatching(pairs, key, itemIds) {
  let earned = 0;
  for (const itemId of itemIds) {
    const placed = pairs[itemId];
    if (placed !== void 0 && placed === key[itemId]) earned += 1;
  }
  const total = itemIds.length;
  const verdict = Object.keys(pairs).length === 0 ? null : earned === total;
  return { verdict, earned, total };
}
function scoreCorrespondence(cells, key, itemIds, columnIds) {
  let earned = 0;
  let placedCount = 0;
  for (const itemId of itemIds) {
    const placedRow = cells[itemId];
    const keyRow = key[itemId];
    for (const columnId of columnIds) {
      const placed = placedRow?.[columnId];
      if (placed !== void 0) placedCount += 1;
      if (placed !== void 0 && placed === keyRow?.[columnId]) earned += 1;
    }
  }
  const total = itemIds.length * columnIds.length;
  const verdict = placedCount === 0 ? null : earned === total;
  return { verdict, earned, total };
}
function scoreOrdering(submitted, authoredOrder, servedOrder) {
  if (sequenceEquals(submitted, servedOrder) && !sequenceEquals(servedOrder, authoredOrder)) {
    return null;
  }
  return sequenceEquals(submitted, authoredOrder);
}
function sequenceEquals(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

// packages/viewer/src/server/grading/graphs.ts
var values1D = (work) => work.points.map(([value]) => value);
var heights = (work) => work.points.map(([, height]) => height);
function isUntouched(work) {
  if (work.noSolution === true) return false;
  if (typeof work.equation === "string" && work.equation.trim() !== "") {
    return false;
  }
  if (work.dragged === true) return false;
  if (work.points.length > 0) return false;
  if (work.parts?.some((p) => (p.points?.length ?? 0) > 0)) return false;
  if (work.domain && (work.domain.minX !== void 0 || work.domain.maxX !== void 0)) {
    return false;
  }
  return true;
}
function graphTakesInput(block) {
  const type = block.interaction?.type;
  return typeof type === "string" && type !== "display";
}
function scoreGraphBlock(block, work) {
  const interaction = block.interaction;
  const type = interaction?.type;
  if (!interaction || !type || !graphTakesInput(block)) return null;
  if (work.interaction && work.interaction !== type) return null;
  if (isUntouched(work)) return null;
  if (work.noSolution === true) {
    if (block.allowNoSolution !== true) return false;
    return block.noSolutionCorrect === true;
  }
  switch (block.type) {
    case "interactive_graph":
      return scoreInteractiveGraph(interaction, type, work);
    case "number_line":
      return scoreNumberLine(interaction, type, work);
    case "data_plot":
      return scoreDataPlot(block, interaction, type, work);
    default:
      return null;
  }
}
function curveOf(work) {
  const first = work.parts?.[0]?.points;
  return first?.length ? first : work.points;
}
function selectGraphMistake(block, work) {
  if (block.type !== "interactive_graph") return null;
  const interaction = block.interaction;
  const type = interaction?.type;
  if (!interaction || !type) return null;
  if (work.noSolution === true) return null;
  const models = interaction.models;
  const keys = interaction.inequalities;
  if ((models?.length ?? 0) > 1 || (keys?.length ?? 0) > 1) return null;
  const part = work.parts?.[0];
  const side = part?.side ?? null;
  const strict = part?.strict === true;
  const ans = {
    points: type === "plot_function" || type === "transform_curve" ? curveOf(work) : work.points,
    strict,
    side,
    shape: work.shape ?? null,
    endpointStyles: work.endpointStyles,
    // transform_curve channels: parse the typed equation ONCE (capped; an
    // unparseable entry is simply "typed no function") and carry the drag bit.
    ...type === "transform_curve" ? {
      dragged: work.dragged === true,
      typedModel: (() => {
        const typed = typeof work.equation === "string" ? work.equation.trim() : "";
        if (typed === "" || typed.length > MAX_EQUATION_LENGTH) return null;
        const parsed = parseGraphFormula(typed);
        return parsed.kind === "function" ? parsed.model : null;
      })()
    } : {}
  };
  const entries = block.mistakeFeedback ?? [];
  if (entries.length) {
    const ctx = { interactionType: type };
    if (type === "plot_point") {
      ctx.pointTolerance = num(interaction.tolerance, 0.1);
    }
    if (type === "plot_vector") {
      const v = interaction.vectors?.[0];
      ctx.pointTolerance = num(v?.tolerance, 0.1);
    }
    if ((type === "plot_function" || type === "transform_curve") && models?.length) {
      ctx.keyModel = models[0];
    }
    if (type === "graph_inequality" && keys?.length) {
      ctx.keyModel = keys[0].boundary;
    }
    const matchers = compileMistakeMatchers(
      entries.map((e) => e.match),
      ctx
    );
    const idx = matchAuthoredMistake(matchers, ans);
    const hit = idx !== null ? entries[idx] : void 0;
    if (hit) {
      return {
        feedback: hit.feedback,
        ...hit.misconceptionId ? { misconceptionId: hit.misconceptionId } : {}
      };
    }
  }
  return null;
}
var TYPED_SAMPLE_WINDOW = {
  xMin: -10,
  xMax: 10,
  yMin: -10,
  yMax: 10,
  xGridStep: 1,
  yGridStep: 1
};
var MAX_EQUATION_LENGTH = 256;
function typedEquationMatches(key, typed) {
  if (typed.length === 0 || typed.length > MAX_EQUATION_LENGTH) return false;
  const parsed = parseGraphFormula(typed);
  if (parsed.kind !== "function") return false;
  const sampled = pointsOnModel(
    parsed.model,
    TYPED_SAMPLE_WINDOW,
    handlesForFamily(parsed.model.family)
  );
  const keyFamily = key.family ?? "linear";
  if (sampled.length < handlesForFamily(keyFamily)) return false;
  return scoreFunction(key, sampled);
}
function scoreInteractiveGraph(interaction, type, work) {
  switch (type) {
    case "plot_point": {
      const correctPoints = interaction.correctPoints;
      if (!correctPoints?.length) return false;
      if (work.points.length !== correctPoints.length) return false;
      return scorePoints(
        { correctPoints, tolerance: num(interaction.tolerance, 0.1) },
        work.points
      );
    }
    case "plot_function": {
      const models = interaction.models;
      if (!models?.length) return false;
      if (models.length === 1) {
        const curveOk = scoreFunction(models[0], curveOf(work));
        const domain = readCurveDomain(interaction.domains?.[0]);
        if (!domain) return curveOk;
        const d = work.domain ?? {};
        return curveOk && scoreDomain(domain, {
          ...d.minX !== void 0 ? { minX: d.minX } : {},
          ...d.minStyle !== void 0 ? { minStyle: d.minStyle } : {},
          ...d.maxX !== void 0 ? { maxX: d.maxX } : {},
          ...d.maxStyle !== void 0 ? { maxStyle: d.maxStyle } : {}
        });
      }
      const curves = (work.parts ?? []).map((p) => p.points ?? []);
      return scoreFunctionSystem(
        models,
        curves.length ? curves : [work.points]
      ).correct;
    }
    case "transform_curve": {
      const models = interaction.models;
      if (!models?.length) return false;
      const requireEquation = interaction.requireEquation !== false;
      const dragged = work.dragged === true;
      const typed = typeof work.equation === "string" ? work.equation.trim() : "";
      if (!dragged && typed === "") return null;
      const dragOk = dragged && scoreFunction(models[0], curveOf(work));
      if (!requireEquation) return dragOk;
      return dragOk && typedEquationMatches(models[0], typed);
    }
    case "graph_inequality": {
      const keys = interaction.inequalities;
      if (!keys?.length) return false;
      const parts = (work.parts ?? []).map((p) => ({
        points: p.points ?? work.points,
        strict: p.strict === true,
        side: p.side ?? ""
      }));
      if (keys.length === 1) {
        const only = parts[0];
        if (!only) return false;
        return scoreInequality(keys[0], only);
      }
      return scoreInequalitySystem(keys, parts).correct;
    }
    case "shade_region": {
      const regions = interaction.regions;
      if (!regions?.length) return false;
      return regions.every((region) => scoreRegion(region, work.points));
    }
    case "plot_ray":
    case "plot_segment": {
      if (work.shape === void 0) return null;
      const piece = {
        points: work.points,
        shape: work.shape,
        endpointStyles: work.endpointStyles ?? []
      };
      if (type === "plot_ray") {
        const rays = interaction.rays;
        if (!rays?.length) return false;
        return rays.every((ray) => scoreRay(ray, piece));
      }
      const segments = interaction.segments;
      if (!segments?.length) return false;
      return segments.every((seg) => scoreSegment(seg, piece));
    }
    case "plot_vector": {
      const vectors = interaction.vectors;
      if (!vectors?.length) return false;
      if (work.points.length !== 2) return false;
      return vectors.every(
        (v) => scoreVector(
          { dx: v.dx, dy: v.dy, tolerance: num(v.tolerance, 0.1) },
          work.points
        )
      );
    }
    default:
      return null;
  }
}
function scoreNumberLine(interaction, type, work) {
  switch (type) {
    case "plot_point": {
      const correctPoints = interaction.correctPoints;
      if (!correctPoints?.length) return false;
      if (work.points.length !== correctPoints.length) return false;
      return scoreNumberLinePoints(
        { correctPoints, tolerance: num(interaction.tolerance, 0.1) },
        values1D(work)
      );
    }
    case "plot_interval": {
      const correctInterval = interaction.correctInterval;
      if (!correctInterval) return false;
      const d = work.domain ?? {};
      return scoreNumberLineInterval(
        {
          correctInterval,
          tolerance: num(interaction.tolerance, 0.1)
        },
        {
          ...d.minX !== void 0 ? { min: d.minX } : {},
          ...d.minStyle !== void 0 ? { minStyle: d.minStyle } : {},
          ...d.maxX !== void 0 ? { max: d.maxX } : {},
          ...d.maxStyle !== void 0 ? { maxStyle: d.maxStyle } : {}
        }
      );
    }
    default:
      return null;
  }
}
function scoreDataPlot(block, interaction, type, work) {
  const data = block.data;
  if (!data?.length) return false;
  switch (type) {
    case "build_dotplot":
      return scoreDotplot(data, heights(work));
    case "build_histogram": {
      const config2 = block.config ?? {};
      return scoreHistogram(data, config2, heights(work));
    }
    case "build_boxplot": {
      const h = heights(work);
      if (h.length < 5) return null;
      return scoreBoxplot(data, num(interaction.tolerance, 0.5), {
        min: h[0],
        q1: h[1],
        median: h[2],
        q3: h[3],
        max: h[4]
      });
    }
    default:
      return null;
  }
}
function readCurveDomain(raw) {
  if (raw === null || typeof raw !== "object") return null;
  const d = raw;
  const out = {};
  if (typeof d.min === "number") {
    out.min = d.min;
    out.minStyle = d.minStyle === "open" ? "open" : "closed";
  }
  if (typeof d.max === "number") {
    out.max = d.max;
    out.maxStyle = d.maxStyle === "open" ? "open" : "closed";
  }
  return out.min === void 0 && out.max === void 0 ? null : out;
}
function num(value, fallback) {
  return typeof value === "number" && isFinite(value) ? value : fallback;
}

// packages/viewer/src/container/blockIndex.ts
function looksLikeBlockArray(value) {
  return Array.isArray(value) && value.length > 0 && value.every(
    (item) => typeof item === "object" && item !== null && typeof item.id === "string" && typeof item.type === "string"
  ) && // Inline nodes carry `type` but never `id` + block-ish shape together;
  // require at least one known container-ish key to avoid false positives.
  value.every((item) => {
    const t = item.type;
    return t !== "text" && t !== "blank" && t !== "math_inline" && t !== "hard_break";
  });
}
function childBlocksOf(block) {
  const out = [];
  for (const value of Object.values(block)) {
    if (looksLikeBlockArray(value)) out.push(...value);
  }
  return out;
}

// packages/viewer/src/server/grading/walk.ts
var MalformedDocumentError = class extends Error {
  problems;
  constructor(problems) {
    super(`Structurally broken document: ${problems.join("; ")}`);
    this.name = "MalformedDocumentError";
    this.problems = problems;
  }
};
var PHOTO_TYPES = /* @__PURE__ */ new Set(["photo_response"]);
var FREE_TEXT_TYPES = /* @__PURE__ */ new Set([
  "self_explanation",
  "short_answer",
  "essay"
]);
var GRAPH_TYPES = /* @__PURE__ */ new Set([
  "interactive_graph",
  "number_line",
  "data_plot"
]);
function equivalenceOf(v) {
  return v === "form" || v === "exact-form" ? "form" : "value";
}
function hintOf(block) {
  return Array.isArray(block.hint) && block.hint.length > 0 ? { hint: block.hint } : {};
}
function blankTokenToKey(node) {
  const answer = typeof node.answer === "string" ? node.answer : "";
  const acceptable = Array.isArray(node.acceptableAnswers) ? node.acceptableAnswers.filter(
    (a) => typeof a === "string"
  ) : [];
  const answerType = node.answerType;
  return {
    id: String(node.id ?? ""),
    // `answer` first, then the alternates — one list, matching how the
    // renderer joins them into data-blank-answers.
    answers: [answer, ...acceptable],
    answerType: answerType === "numeric" || answerType === "math" ? answerType : "text",
    ...node.caseSensitive === true ? { caseSensitive: true } : {},
    tolerance: typeof node.tolerance === "number" ? node.tolerance : 0,
    equivalence: equivalenceOf(node.equivalence),
    mistakeFeedback: Array.isArray(node.mistakeFeedback) ? node.mistakeFeedback : [],
    hint: Array.isArray(node.hint) ? node.hint : void 0,
    interchangeableWithPrevious: node.interchangeableWithPrevious === true,
    // Unit-bearing numeric blanks: the required unit + accepted alternates.
    ...typeof node.unit === "string" && node.unit.length > 0 ? {
      unit: node.unit,
      ...Array.isArray(node.acceptableUnits) ? {
        acceptableUnits: node.acceptableUnits.filter(
          (u) => typeof u === "string"
        )
      } : {}
    } : {}
  };
}
function mathPromptToKey(node) {
  const answer = typeof node.answer === "string" ? node.answer : "";
  const acceptable = Array.isArray(node.acceptableAnswers) ? node.acceptableAnswers.filter(
    (a) => typeof a === "string"
  ) : [];
  return {
    id: String(node.id ?? ""),
    answers: [answer, ...acceptable],
    answerType: "math",
    tolerance: typeof node.tolerance === "number" ? node.tolerance : 0,
    equivalence: equivalenceOf(node.equivalence),
    mistakeFeedback: [],
    hint: void 0,
    // A gap never joins an interchangeable run: the flag is a BlankToken field.
    interchangeableWithPrevious: false
  };
}
var ANSWER_TYPES = /* @__PURE__ */ new Set(["text", "numeric", "math"]);
var EQUIVALENCES = /* @__PURE__ */ new Set(["value", "form", "exact-form"]);
function bad(value, ok2) {
  return value !== void 0 && !ok2(value);
}
var isString2 = (v) => typeof v === "string";
var isNumber2 = (v) => typeof v === "number";
var isBoolean2 = (v) => typeof v === "boolean";
var isArrayV = (v) => Array.isArray(v);
var isPlainObject3 = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
function checkItemIds(items, blockId, problems) {
  for (const item of items) {
    if (!isPlainObject3(item)) {
      problems.push(`block ${blockId}: an item entry that is not an object`);
    } else if (typeof item.id !== "string") {
      problems.push(`block ${blockId}: an item without a string id`);
    }
  }
}
function checkKeyFields(node, where, problems, forPrompt) {
  if (bad(node.answer, isString2)) {
    problems.push(`${where}: answer is not a string`);
  }
  if (bad(node.acceptableAnswers, isArrayV)) {
    problems.push(`${where}: acceptableAnswers is not an array`);
  } else if (Array.isArray(node.acceptableAnswers)) {
    if (!node.acceptableAnswers.every(isString2)) {
      problems.push(`${where}: acceptableAnswers has a non-string entry`);
    }
  }
  if (bad(node.answerType, (v) => ANSWER_TYPES.has(v))) {
    problems.push(`${where}: answerType is outside the vocabulary`);
  }
  if (bad(node.tolerance, isNumber2)) {
    problems.push(`${where}: tolerance is not a number`);
  }
  if (bad(node.equivalence, (v) => EQUIVALENCES.has(v))) {
    problems.push(`${where}: equivalence is outside the vocabulary`);
  }
  if (forPrompt) return;
  if (bad(node.mistakeFeedback, isArrayV)) {
    problems.push(`${where}: mistakeFeedback is not an array`);
  }
  if (bad(node.hint, isArrayV)) {
    problems.push(`${where}: hint is not an array`);
  }
  if (bad(node.interchangeableWithPrevious, isBoolean2)) {
    problems.push(`${where}: interchangeableWithPrevious is not a boolean`);
  }
}
function collectInBandKeys(value, out, isChildBlockArray, blockId, problems) {
  if (Array.isArray(value)) {
    if (isChildBlockArray(value)) return;
    for (const item of value) {
      collectInBandKeys(item, out, isChildBlockArray, blockId, problems);
    }
    return;
  }
  if (value === null || typeof value !== "object") return;
  const node = value;
  if (node.type === "blank" && typeof node.id !== "string") {
    problems.push(`block ${blockId}: a blank token without a string id`);
  }
  if (node.type === "blank" && typeof node.id === "string") {
    checkKeyFields(node, `block ${blockId}: blank ${node.id}`, problems, false);
    out.push(blankTokenToKey(node));
    return;
  }
  if (typeof node.type === "string" && PROMPT_CARRIER_TYPES.has(node.type)) {
    if (bad(node.prompts, isArrayV)) {
      problems.push(`block ${blockId}: prompts is not an array`);
    }
    if (Array.isArray(node.prompts)) {
      for (const prompt of node.prompts) {
        if (prompt === null || typeof prompt !== "object") {
          problems.push(`block ${blockId}: a prompt entry that is not an object`);
          continue;
        }
        const p = prompt;
        if (typeof p.id !== "string") {
          problems.push(`block ${blockId}: a prompt without a string id`);
        } else {
          checkKeyFields(p, `block ${blockId}: prompt ${p.id}`, problems, true);
        }
        out.push(mathPromptToKey(p));
      }
    }
  }
  for (const child of Object.values(node)) {
    collectInBandKeys(child, out, isChildBlockArray, blockId, problems);
  }
}
function visit(block, inv, problems) {
  const id = typeof block.id === "string" ? block.id : "";
  const type = typeof block.type === "string" ? block.type : "";
  if (bad(block.id, isString2)) {
    problems.push(`a block whose id is not a string (${JSON.stringify(block.id)})`);
  }
  if (bad(block.type, isString2)) {
    problems.push(`block ${id || "<no id>"}: type is not a string`);
  }
  if (bad(block.solution, isArrayV)) {
    problems.push(`block ${id || "<no id>"}: solution is not an array`);
  }
  if (!id) return;
  if (Array.isArray(block.solution) && block.solution.length > 0) {
    inv.solutions.push({ blockId: id, solution: block.solution });
  }
  const inBand = [];
  collectInBandKeys(block, inBand, looksLikeBlockArray, id, problems);
  if (inBand.length > 0) {
    inv.blankGroupsByBlock.push({ blockId: id, keys: inBand });
  }
  switch (type) {
    case "multiple_choice": {
      if (bad(block.choices, isArrayV)) {
        problems.push(`block ${id}: choices is not an array`);
      }
      if (Array.isArray(block.choices)) {
        for (const c of block.choices) {
          if (!isPlainObject3(c)) {
            problems.push(`block ${id}: a choice entry that is not an object`);
            continue;
          }
          const choice = c;
          if (typeof choice.id !== "string") {
            problems.push(`block ${id}: a choice without a string id`);
          }
          if (bad(choice.correct, isBoolean2)) {
            problems.push(`block ${id}: a choice whose correct flag is not a boolean`);
          }
          if (bad(choice.feedback, isArrayV)) {
            problems.push(`block ${id}: a choice whose feedback is not an array`);
          }
        }
      }
      const choices = Array.isArray(block.choices) ? block.choices : [];
      inv.multipleChoice.push({
        blockId: id,
        ...hintOf(block),
        correctIds: choices.filter((c) => c.correct === true).map((c) => String(c.id)),
        choices: choices.map((c) => ({
          id: String(c.id),
          correct: c.correct === true,
          ...Array.isArray(c.feedback) ? { feedback: c.feedback } : {},
          ...typeof c.misconceptionId === "string" && c.misconceptionId ? { misconceptionId: c.misconceptionId } : {}
        }))
      });
      break;
    }
    case "matching": {
      if (bad(block.items, isArrayV)) {
        problems.push(`block ${id}: items is not an array`);
      }
      if (bad(block.key, isPlainObject3)) {
        problems.push(`block ${id}: key is not an object`);
      } else if (isPlainObject3(block.key)) {
        if (!Object.values(block.key).every(isString2)) {
          problems.push(`block ${id}: key has a non-string target`);
        }
      }
      const items = Array.isArray(block.items) ? block.items : [];
      checkItemIds(items, id, problems);
      inv.matching.push({
        blockId: id,
        ...hintOf(block),
        key: block.key ?? {},
        itemIds: items.map((i) => String(i.id))
      });
      break;
    }
    case "correspondence": {
      if (bad(block.items, isArrayV)) {
        problems.push(`block ${id}: items is not an array`);
      }
      if (bad(block.targetColumns, isArrayV)) {
        problems.push(`block ${id}: targetColumns is not an array`);
      }
      if (bad(block.key, isPlainObject3)) {
        problems.push(`block ${id}: key is not an object`);
      } else if (isPlainObject3(block.key)) {
        for (const row of Object.values(block.key)) {
          if (!isPlainObject3(row)) {
            problems.push(`block ${id}: key has a non-object row`);
            break;
          }
          if (!Object.values(row).every(isString2)) {
            problems.push(`block ${id}: key has a non-string target`);
            break;
          }
        }
      }
      const items = Array.isArray(block.items) ? block.items : [];
      checkItemIds(items, id, problems);
      const rawColumns = Array.isArray(block.targetColumns) ? block.targetColumns : [];
      inv.correspondence.push({
        blockId: id,
        key: block.key ?? {},
        itemIds: items.map((i) => String(i.id)),
        columnIds: rawColumns.map((c) => String(c.id))
      });
      break;
    }
    case "ordering": {
      if (bad(block.items, isArrayV)) {
        problems.push(`block ${id}: items is not an array`);
      }
      const items = Array.isArray(block.items) ? block.items : [];
      checkItemIds(items, id, problems);
      inv.ordering.push({ blockId: id, authoredOrder: items.map((i) => String(i.id)), ...hintOf(block) });
      break;
    }
    case "table": {
      if (bad(block.rows, isArrayV)) {
        problems.push(`block ${id}: rows is not an array`);
      }
      if (Array.isArray(block.rows)) {
        for (const row of block.rows) {
          if (!isPlainObject3(row)) {
            problems.push(`block ${id}: a row that is not an object`);
            continue;
          }
          const cells = row.cells;
          if (bad(cells, isArrayV)) {
            problems.push(`block ${id}: a row whose cells is not an array`);
            continue;
          }
          for (const cell of Array.isArray(cells) ? cells : []) {
            if (!isPlainObject3(cell)) {
              problems.push(`block ${id}: a cell that is not an object`);
              continue;
            }
            if (bad(cell.content, isArrayV)) {
              problems.push(`block ${id}: a cell whose content is not an array`);
            }
          }
        }
      }
      break;
    }
    default:
      if (FREE_TEXT_TYPES.has(type)) {
        inv.freeText.push(id);
      } else if (PHOTO_TYPES.has(type)) {
        const max = block.maxPhotos;
        inv.photos.push({ blockId: id, maxPhotos: max === 2 || max === 3 ? max : 1 });
      } else if (GRAPH_TYPES.has(type)) {
        inv.graphs.push({ blockId: id, block });
      }
      break;
  }
  for (const child of childBlocksOf(block)) visit(child, inv, problems);
}
function findSection(doc, sectionId) {
  for (const section of doc.sections ?? []) {
    if (section.id === sectionId) return section;
  }
  return null;
}
function inventorySection(section, options = {}) {
  const inv = {
    blankGroupsByBlock: [],
    multipleChoice: [],
    matching: [],
    correspondence: [],
    ordering: [],
    graphs: [],
    freeText: [],
    photos: [],
    solutions: []
  };
  const problems = [];
  const raw = section;
  if (bad(raw.rows, isArrayV)) {
    problems.push("section: rows is not an array");
  }
  for (const row of Array.isArray(raw.rows) ? section.rows ?? [] : []) {
    if (!isPlainObject3(row)) {
      problems.push("section: a row that is not an object");
      continue;
    }
    if (bad(row.columns, isArrayV)) {
      problems.push("section: a row whose columns is not an array");
    }
    for (const column of Array.isArray(row.columns) ? row.columns : []) {
      if (!isPlainObject3(column)) {
        problems.push("section: a column that is not an object");
        continue;
      }
      if (bad(column.blocks, isArrayV)) {
        problems.push("section: a column whose blocks is not an array");
      }
      for (const block of Array.isArray(column.blocks) ? column.blocks : []) {
        if (!isPlainObject3(block)) {
          problems.push("section: a blocks entry that is not an object");
          continue;
        }
        visit(block, inv, problems);
      }
    }
  }
  if (problems.length > 0 && options.integrity !== "coerce") {
    throw new MalformedDocumentError(problems);
  }
  return inv;
}

// packages/viewer/src/sanitize/prng.ts
function seedFrom(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = a + 1831565813 >>> 0;
    let t = a;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// packages/viewer/src/sanitize/seedValues.ts
function sampleDistinct(rng, n, min, max) {
  const size = max - min + 1;
  const count = Math.min(n, size);
  const swapped = /* @__PURE__ */ new Map();
  const out = [];
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(rng() * (size - i));
    const vi = swapped.get(i) ?? i;
    const vj = swapped.get(j) ?? j;
    swapped.set(j, vi);
    out.push(min + vj);
  }
  return out;
}
var SPELLINGS = /* @__PURE__ */ new WeakMap();
var PLACES = /* @__PURE__ */ new WeakMap();
var FIXED_DECIMAL = /^-?\d+\.(\d+)$/;
function fixedPlaces(text, values) {
  const spelt = text ?? values.map(String);
  if (spelt.length !== values.length || values.length === 0) return void 0;
  let d;
  for (const t of spelt) {
    const m = FIXED_DECIMAL.exec(t.trim());
    if (!m) return void 0;
    const here = m[1].length;
    if (d !== void 0 && here !== d) return void 0;
    d = here;
  }
  return d !== void 0 && d <= 10 ? d : void 0;
}
function deriveSeedValues(vars, seed) {
  const out = {};
  const spelled = {};
  const places = {};
  for (const v of vars) {
    const rng = mulberry32(seedFrom(`${seed}:${v.name}`));
    const spec = v.spec;
    if (spec.kind === "int") {
      out[v.name] = spec.min + Math.floor(rng() * (spec.max - spec.min + 1));
    } else if (spec.kind === "list") {
      const i = Math.floor(rng() * spec.values.length);
      out[v.name] = spec.values[i];
      const text = spec.text?.[i]?.trim();
      if (text !== void 0 && text !== "" && Number(text) === spec.values[i]) {
        spelled[v.name] = text;
      }
      const d = fixedPlaces(spec.text, spec.values);
      if (d !== void 0) places[v.name] = d;
    } else {
      out[v.name] = sampleDistinct(rng, spec.n, spec.min, spec.max);
    }
  }
  if (Object.keys(spelled).length > 0) SPELLINGS.set(out, spelled);
  if (Object.keys(places).length > 0) PLACES.set(out, places);
  return out;
}
function formatSeedValue(value) {
  if (Array.isArray(value)) return value.map(String).join(", ");
  return String(value);
}
function seedText(values, name25) {
  const v = values[name25];
  if (v === void 0) return void 0;
  if (!Array.isArray(v)) {
    const spelled = SPELLINGS.get(values)?.[name25];
    if (spelled !== void 0) return spelled;
  }
  return formatSeedValue(v);
}
function seedPlaces(values, name25) {
  return PLACES.get(values)?.[name25];
}

// packages/viewer/src/sanitize/substitute.ts
var REF_RE = /\{([a-z][a-z0-9_]*)\}/g;
var SEED_MACRO_RE = /\\seed\{([a-z][a-z0-9_]*)\}/g;
var NAME_RE = /(?<![a-zA-Z_])[a-z][a-z0-9_]*/g;
function bindSeedNames(expr, values, opts = {}) {
  const args = opts.samples === "args";
  return expr.replace(NAME_RE, (name25, offset) => {
    const v = values[name25];
    if (v === void 0) return name25;
    const times = /[0-9.]/.test(expr[offset - 1] ?? "") ? "*" : "";
    if (!Array.isArray(v)) return `${times}(${v})`;
    return times + (args ? v.join(",") : `[${v.join(",")}]`);
  });
}
function substituteText(text, values) {
  return text.replace(REF_RE, (whole, name25) => seedText(values, name25) ?? whole);
}
function substituteLatex(latex, values) {
  return latex.replace(SEED_MACRO_RE, (whole, name25) => {
    return Array.isArray(values[name25]) ? whole : seedText(values, name25) ?? whole;
  });
}
function substituteSeedValues(doc, values) {
  if (Object.keys(values).length === 0) return doc;
  return walk(doc, values);
}
function substituteBySection(doc, activityValues, dol) {
  if (!dol) return substituteSeedValues(doc, activityValues);
  const d = doc;
  const { sections, ...rest } = d;
  const outer = substituteSeedValues(rest, activityValues);
  return {
    ...outer,
    sections: (sections ?? []).map(
      (s) => s.id === dol.id ? substituteSeedValues(s, dol.values) : substituteSeedValues(s, activityValues)
    )
  };
}
function walk(node, values) {
  if (Array.isArray(node)) return node.map((n) => walk(n, values));
  if (node === null || typeof node !== "object") return node;
  const obj = node;
  if (obj.type === "data_plot" && typeof obj.dataVar === "string") {
    const drawn = values[obj.dataVar];
    if (Array.isArray(drawn) && drawn.length > 0) {
      const rest = {};
      for (const [k, v] of Object.entries(obj)) {
        rest[k] = k === "data" ? [...drawn] : walk(v, values);
      }
      return rest;
    }
  }
  if (obj.type === "text" && typeof obj.text === "string") {
    const swapped = substituteText(obj.text, values);
    if (swapped === obj.text) return obj;
    return { ...obj, text: swapped };
  }
  let changed = false;
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (k === "latex" && typeof v === "string") {
      const swapped = substituteLatex(v, values);
      if (swapped !== v) changed = true;
      out[k] = swapped;
      continue;
    }
    const w = walk(v, values);
    if (w !== v) changed = true;
    out[k] = w;
  }
  return changed ? out : obj;
}

// packages/viewer/src/seeded/resolveEntry.ts
function resolveSeededEntry(entry, answerType, values) {
  const bound = bindSeedNames(entry, values);
  if (bound === entry) return entry;
  const args = bindSeedNames(entry, values, { samples: "args" });
  if (answerType === "math") {
    if (args === bound) return bound;
    if (freeVariables(args).length === 0) {
      const v = compileFunction(args)?.(0);
      if (v !== void 0 && Number.isFinite(v)) return String(v);
    }
    return args;
  }
  const fn = compileFunction(args);
  if (fn) {
    const v = fn(0);
    if (Number.isFinite(v)) return String(v);
  }
  return bound;
}
function displaySeededEntry(entry, answerType, values, tolerance) {
  const resolved = resolveSeededEntry(entry, answerType, values);
  if (resolved === entry) return resolved;
  if (answerType !== "math" || /^-?\d[\d.]*(?:e[+-]?\d+)?$/.test(resolved)) {
    return toTolerance(displayNumber(resolved, spelledPlaces(entry, values)), tolerance);
  }
  if (/^[\d.\s+\-*()]+$/.test(resolved) && freeVariables(resolved).length === 0) {
    const v = compileFunction(resolved)?.(0);
    if (v !== void 0 && Number.isFinite(v)) return toTolerance(displayNumber(String(v), spelledPlaces(entry, values)), tolerance);
  }
  return displayFormKey(resolved) ?? resolved;
}
function toTolerance(shown, tolerance) {
  if (tolerance === void 0 || !(tolerance > 0) || tolerance > 1 || /e/i.test(shown)) return shown;
  const exp = -Math.log10(tolerance);
  if (Math.abs(exp - Math.round(exp)) > 1e-9) return shown;
  const places = Math.round(exp);
  const n = Number(shown);
  if (!Number.isFinite(n)) return shown;
  const dot = shown.indexOf(".");
  const has = dot < 0 ? 0 : shown.length - dot - 1;
  if (has <= places) return shown;
  const out = n.toFixed(places);
  return /^-0(?:\.0+)?$/.test(out) ? out.slice(1) : out;
}
var NAME_RE2 = /(?<![a-zA-Z0-9_])[a-z][a-z0-9_]*/g;
function spelledPlaces(entry, values) {
  let d = 0;
  for (const name25 of entry.match(NAME_RE2) ?? []) {
    d = Math.max(d, seedPlaces(values, name25) ?? 0);
  }
  return d;
}
function displayNumber(resolved, places = 0) {
  if (!/^-?\d/.test(resolved)) return resolved;
  const n = Number(resolved);
  if (!Number.isFinite(n)) return resolved;
  const shown = String(Number(n.toPrecision(15)));
  if (places === 0 || /e/i.test(shown)) return shown;
  const dot = shown.indexOf(".");
  const has = dot < 0 ? 0 : shown.length - dot - 1;
  return has >= places ? shown : Number(shown).toFixed(places);
}

// packages/viewer/src/server/grading/seededKeys.ts
function evaluateSeededKeys(keys, values) {
  if (Object.keys(values).length === 0) return keys;
  return keys.map((key) => {
    const answers = key.answers.map(
      (a) => resolveSeededEntry(a, key.answerType, values)
    );
    const mistakeFeedback = key.mistakeFeedback.map((m) => ({
      ...m,
      match: resolveSeededEntry(m.match, key.answerType, values)
    }));
    const unchanged = answers.every((a, i) => a === key.answers[i]) && mistakeFeedback.every((m, i) => m.match === key.mistakeFeedback[i].match);
    return unchanged ? key : { ...key, answers, mistakeFeedback };
  });
}

// packages/viewer/src/server/grading/sectionResponses.ts
function pick2(map2, keep) {
  const out = {};
  for (const [id, value] of Object.entries(map2)) {
    if (keep.has(id)) out[id] = value;
  }
  return out;
}
function responsesInSection(document, sectionId, responses) {
  const section = findSection(document, sectionId);
  if (!section) return null;
  const inv = inventorySection(section);
  const blanks = new Set(inv.blankGroupsByBlock.flatMap((g) => g.keys.map((k) => k.id)));
  return {
    blanks: pick2(responses.blanks, blanks),
    choices: pick2(responses.choices, new Set(inv.multipleChoice.map((m) => m.blockId))),
    matches: pick2(responses.matches, new Set(inv.matching.map((m) => m.blockId))),
    correspondences: pick2(
      responses.correspondences,
      new Set(inv.correspondence.map((c) => c.blockId))
    ),
    orderings: pick2(responses.orderings, new Set(inv.ordering.map((o) => o.blockId))),
    freeText: pick2(responses.freeText, new Set(inv.freeText)),
    graphs: pick2(responses.graphs, new Set(inv.graphs.map((g) => g.blockId))),
    photos: responses.photos
  };
}

// packages/viewer/src/server/grading/index.ts
function isDolSection(section) {
  const dol = section.dol;
  return dol !== void 0 && dol !== null;
}
var PhotosMismatchError = class extends Error {
  constructor(detail) {
    super(`Photos do not match this section: ${detail}`);
    this.name = "PhotosMismatchError";
  }
};
var SectionNotFoundError = class extends Error {
  constructor(sectionId) {
    super(`Section not found: ${sectionId}`);
    this.name = "SectionNotFoundError";
  }
};
function gradeSection(input) {
  const section = findSection(input.document, input.sectionId);
  if (!section) throw new SectionNotFoundError(input.sectionId);
  const inv = inventorySection(section);
  const items = {};
  const hints = !isDolSection(section);
  for (const { keys } of inv.blankGroupsByBlock) {
    const resolved = evaluateSeededKeys(keys, input.seedValues ?? {});
    for (const group of groupBlanks(resolved)) {
      const raws = group.map((key) => input.responses.blanks[key.id] ?? "");
      const verdicts = group.length === 1 ? [scoreBlank(raws[0] ?? "", group[0])] : scoreBlankGroup(group, raws);
      group.forEach((key, i) => {
        const verdict = verdicts[i];
        if (verdict === null || verdict === void 0) return;
        const { feedback, misconceptionId } = selectBlankOutcome(
          raws[i] ?? "",
          key,
          verdict,
          group,
          hints
        );
        items[key.id] = {
          verdict: verdict ? "correct" : "incorrect",
          ...feedback ? { feedback: sanitizeOut(feedback) } : {},
          ...misconceptionId ? { misconceptionIds: [misconceptionId] } : {}
        };
      });
    }
  }
  for (const mc of inv.multipleChoice) {
    const selected = input.responses.choices[mc.blockId];
    if (selected === void 0) continue;
    const verdict = scoreMultipleChoice(selected, mc.correctIds);
    if (verdict === null) continue;
    const perChoice = selectChoiceFeedback(selected, mc.choices);
    const feedback = mc.choices.filter((c) => perChoice.has(c.id)).flatMap((c) => perChoice.get(c.id) ?? []);
    const misconceptionIds = verdict ? [] : selectChoiceMisconceptions(selected, mc.choices);
    const wrongSaidSomething = mc.choices.some((c) => !c.correct && perChoice.has(c.id));
    const shown = hints && !verdict && mc.hint && !wrongSaidSomething ? [...feedback, ...mc.hint] : feedback;
    items[mc.blockId] = {
      verdict: verdict ? "correct" : "incorrect",
      ...shown.length ? { feedback: sanitizeOut(shown) } : {},
      ...misconceptionIds.length ? { misconceptionIds } : {}
    };
  }
  for (const m of inv.matching) {
    const pairs = input.responses.matches[m.blockId];
    if (pairs === void 0) continue;
    const score = scoreMatching(pairs, m.key, m.itemIds);
    if (score.verdict === null) continue;
    items[m.blockId] = {
      verdict: score.verdict ? "correct" : "incorrect",
      ...hints && !score.verdict && m.hint ? { feedback: sanitizeOut(m.hint) } : {}
    };
  }
  for (const c of inv.correspondence) {
    const cells = input.responses.correspondences?.[c.blockId];
    if (cells === void 0) continue;
    const score = scoreCorrespondence(cells, c.key, c.itemIds, c.columnIds);
    if (score.verdict === null) continue;
    items[c.blockId] = { verdict: score.verdict ? "correct" : "incorrect" };
  }
  for (const o of inv.ordering) {
    const submitted = input.responses.orderings[o.blockId];
    if (submitted === void 0) continue;
    const served = input.servedOrderings?.[o.blockId] ?? o.authoredOrder;
    const verdict = scoreOrdering(submitted, o.authoredOrder, served);
    if (verdict === null) continue;
    items[o.blockId] = {
      verdict: verdict ? "correct" : "incorrect",
      ...hints && !verdict && o.hint ? { feedback: sanitizeOut(o.hint) } : {}
    };
  }
  for (const g of inv.graphs) {
    const work = input.responses.graphs[g.blockId];
    if (work === void 0) continue;
    const verdict = scoreGraphBlock(g.block, work);
    if (verdict === null) continue;
    const mistake = verdict ? null : selectGraphMistake(g.block, work);
    const feedback = mistake?.feedback ? sanitizeOut(mistake.feedback) : void 0;
    items[g.blockId] = {
      verdict: verdict ? "correct" : "incorrect",
      ...feedback?.length ? { feedback } : {},
      ...mistake?.misconceptionId ? { misconceptionIds: [mistake.misconceptionId] } : {}
    };
  }
  for (const blockId of inv.freeText) {
    const text = input.responses.freeText[blockId];
    if (text === void 0) continue;
    if (text.trim() === "") continue;
    items[blockId] = { verdict: "recorded" };
  }
  const photoBlocks = new Map(inv.photos.map((p) => [p.blockId, p.maxPhotos]));
  for (const [blockId, refs] of Object.entries(input.responses.photos ?? {})) {
    const max = photoBlocks.get(blockId);
    if (max === void 0) throw new PhotosMismatchError(`${blockId} is not a photo question here`);
    if (refs.length > max) throw new PhotosMismatchError(`${blockId} allows ${max}`);
    if (refs.length > 0) items[blockId] = { verdict: "recorded" };
  }
  const solutions = {};
  for (const { blockId, solution } of inv.solutions) {
    solutions[blockId] = sanitizeOut(solution);
  }
  return {
    wireVersion: CHECK_WIRE_VERSION,
    sectionId: input.sectionId,
    items,
    solutions
  };
}
function sanitizeOut(nodes) {
  return sanitizeInlineContent(nodes);
}

// packages/viewer/src/server/rpcStatus.ts
var RPC_FAILED_MESSAGE = "Something went wrong on our side";
var JWT_CODES = /* @__PURE__ */ new Set(["PGRST301", "PGRST302", "PGRST303"]);
function rpcStatus(error2, httpStatus) {
  const message = error2?.message ?? "";
  if (message.includes("Not available")) return 404;
  if (httpStatus === 401) return 401;
  if (message === "Not authorized") return 401;
  if (error2?.code !== void 0 && JWT_CODES.has(error2.code)) return 401;
  return 500;
}
function rpcFailure(label, error2, httpStatus) {
  const status = rpcStatus(error2, httpStatus);
  if (status === 404) return { status, message: "Not available" };
  if (status === 401) {
    console.warn(`[${label}] RPC refused the caller's token:`, {
      status: httpStatus,
      code: error2?.code,
      message: error2?.message
    });
    return { status, message: "Your session has expired. Please sign in again." };
  }
  console.error(`[${label}] RPC error:`, { status: httpStatus, error: error2 });
  return { status, message: RPC_FAILED_MESSAGE };
}

// packages/viewer/src/server/jwt.ts
function jwtSub(authHeader) {
  const token = authHeader.replace(/^Bearer\s+/i, "");
  const payload = token.split(".")[1];
  if (!payload) return null;
  try {
    const json = JSON.parse(
      atob(payload.replace(/-/g, "+").replace(/_/g, "/"))
    );
    return typeof json.sub === "string" ? json.sub : null;
  } catch {
    return null;
  }
}

// packages/viewer/src/sanitize/dolForm.ts
function findDolSection(doc) {
  const sections = doc?.sections;
  if (!Array.isArray(sections)) return null;
  for (const s of sections) {
    if (s && typeof s === "object" && s.dol && typeof s.dol === "object" && typeof s.id === "string") {
      return { id: s.id, dol: s.dol };
    }
  }
  return null;
}
function dolSeedKey(baseSeed, form) {
  return form <= 1 ? baseSeed : `${baseSeed}:dol:${form}`;
}
function rowIndex(key, rows) {
  return Math.floor(mulberry32(seedFrom(key))() * rows);
}
function dolRowIndex(baseSeed, group, rows, form) {
  if (rows <= 1) return 0;
  const first = rowIndex(`${baseSeed}:dol:g${group}`, rows);
  if (form <= 1) return first;
  const drawn = rowIndex(`${dolSeedKey(baseSeed, form)}:g${group}`, rows);
  return drawn === first ? (drawn + 1) % rows : drawn;
}
function deriveDolValues(dol, baseSeed, form) {
  const out = {};
  (dol.seed?.tables ?? []).forEach((table, g) => {
    const row = table.rows[dolRowIndex(baseSeed, g, table.rows.length, form)] ?? table.rows[0] ?? [];
    table.columns.forEach((name25, i) => {
      const v = row[i];
      if (typeof v === "number") out[name25] = v;
    });
  });
  return out;
}
function dolAllowance(dol) {
  return dol.retake === true ? 2 : 1;
}

// packages/viewer/src/sanitize/serveSeed.ts
function serveSeed(versionId, studentId) {
  return `${versionId}:${studentId}`;
}

// packages/viewer/src/server/grading/gradedIds.ts
var FAMILY_JUDGED = {
  blankGroupsByBlock: "auto",
  multipleChoice: "auto",
  matching: "auto",
  correspondence: "auto",
  ordering: "auto",
  graphs: "auto",
  freeText: "hand",
  photos: "hand",
  solutions: "none"
};
function autoGradedIdsOf(inv) {
  const ids = {
    blankGroupsByBlock: () => inv.blankGroupsByBlock.flatMap((g) => g.keys.map((k) => k.id)),
    multipleChoice: () => inv.multipleChoice.map((m) => m.blockId),
    matching: () => inv.matching.map((m) => m.blockId),
    correspondence: () => inv.correspondence.map((c) => c.blockId),
    ordering: () => inv.ordering.map((o) => o.blockId),
    // A display-only graph is a stimulus with no verdict: not a part to get right.
    graphs: () => inv.graphs.filter((g) => graphTakesInput(g.block)).map((g) => g.blockId),
    freeText: () => inv.freeText,
    photos: () => inv.photos.map((p) => p.blockId),
    solutions: () => inv.solutions.map((x) => x.blockId)
  };
  return Object.keys(FAMILY_JUDGED).filter((family) => FAMILY_JUDGED[family] === "auto").flatMap((family) => ids[family]());
}

// packages/viewer/src/server/dolPrimary.ts
function sectionOf(doc, sectionId) {
  const sections = doc.sections ?? [];
  return sections.find((s) => s.id === sectionId) ?? null;
}
function dolPrimary(doc, sectionId) {
  const section = sectionOf(doc, sectionId);
  for (const row of section?.rows ?? []) {
    for (const column of row.columns ?? []) {
      for (const block of column.blocks ?? []) {
        if (block && typeof block === "object" && isGradeable(block)) {
          const b = block;
          return { block: b, rubric: isManuallyGraded(block.type) };
        }
      }
    }
  }
  return null;
}

// packages/viewer/src/server/dol.ts
function seedContextFor(rawDoc, versionId, studentId, sectionId, form) {
  const base = serveSeed(versionId, studentId);
  const seedVars = rawDoc.meta?.seedVars ?? [];
  const activityValues = seedVars.length > 0 ? deriveSeedValues(seedVars, base) : {};
  const dol = findDolSection(rawDoc);
  if (!dol) {
    return { doc: substituteBySection(rawDoc, activityValues), seedValues: activityValues };
  }
  const isDol = dol.id === sectionId;
  const dolForm = isDol ? form : 1;
  const dolValues = deriveDolValues(dol.dol, base, dolForm);
  return {
    doc: substituteBySection(rawDoc, activityValues, { id: dol.id, values: dolValues }),
    seedValues: isDol ? dolValues : activityValues,
    ...isDol ? { seedKey: dolSeedKey(base, dolForm) } : {}
  };
}
function autoGradedIds(block) {
  return autoGradedIdsOf(
    inventorySection({ rows: [{ columns: [{ blocks: [block] }] }] })
  );
}
function primaryCorrect(primary, items) {
  if (!primary || primary.rubric) return false;
  const inv = inventorySection({ rows: [{ columns: [{ blocks: [primary.block] }] }] });
  if (inv.freeText.length > 0) return false;
  const expected = autoGradedIds(primary.block);
  return expected.length > 0 && expected.every((id) => items[id]?.verdict === "correct");
}

// packages/viewer/src/server/uuid.ts
var UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// packages/viewer/src/server/cappedBody.ts
async function readCappedBody(req, limit) {
  if (!req.body) return new Uint8Array(0);
  const reader = req.body.getReader();
  const chunks = [];
  let total = 0;
  for (; ; ) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > limit) {
      await reader.cancel().catch(() => void 0);
      return "too_big";
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.length;
  }
  return out;
}

// packages/viewer/src/sanitize/shuffle.ts
function seededShuffle(items, seedKey) {
  const out = [...items];
  const next = mulberry32(seedFrom(seedKey));
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    const a = out[i];
    out[i] = out[j];
    out[j] = a;
  }
  if (out.length > 1 && out.every((value, i) => value === items[i])) {
    out.push(out.shift());
  }
  return out;
}
function applyServeShuffles(doc, seedKey, sectionSeedKeys) {
  const clone3 = structuredClone(doc);
  let key = seedKey;
  const shuffleBlock = (block) => {
    const type = block.type;
    const entry = typeof type === "string" && type in blockRegistry ? blockRegistry[type] : void 0;
    if (!entry) return;
    for (const field of entry.sanitize.serveShuffled ?? []) {
      const arr = block[field];
      if (Array.isArray(arr)) {
        block[field] = seededShuffle(
          arr,
          `${key}:${String(block.id ?? "")}:${field}`
        );
      }
    }
    for (const field of entry.sanitize.childBlocks ?? []) {
      const children = block[field];
      if (Array.isArray(children)) {
        for (const child of children) {
          if (child !== null && typeof child === "object") {
            shuffleBlock(child);
          }
        }
      }
    }
  };
  for (const section of clone3.sections) {
    key = sectionSeedKeys?.[section.id ?? ""] ?? seedKey;
    for (const row of section.rows) {
      for (const column of row.columns) {
        for (const block of column.blocks) {
          if (block !== null && typeof block === "object") {
            shuffleBlock(block);
          }
        }
      }
    }
  }
  return clone3;
}

// packages/viewer/src/server/practice-handler.ts
var MAX_SEQ = 50;
function validatePracticeStartRequest(body) {
  const fail2 = (message, code) => ({ ok: false, failure: { message, code } });
  if (body === null || typeof body !== "object") return fail2("Body must be a JSON object", "malformed_body");
  const b = body;
  if (b.wireVersion !== CHECK_WIRE_VERSION) {
    return fail2(
      `Unsupported wire version ${String(b.wireVersion)}; expected ${CHECK_WIRE_VERSION}`,
      "wire_version_mismatch"
    );
  }
  if (typeof b.classId !== "string" || !UUID_RE.test(b.classId)) {
    return fail2("classId must be a UUID", "bad_class_id");
  }
  if (b.start !== void 0 && typeof b.start !== "boolean") {
    return fail2("start must be a boolean", "bad_start");
  }
  return {
    ok: true,
    request: { wireVersion: CHECK_WIRE_VERSION, mode: "practice-start", classId: b.classId, start: b.start === true }
  };
}
function validateDolPracticeStartRequest(body) {
  const fail2 = (message, code) => ({ ok: false, failure: { message, code } });
  if (body === null || typeof body !== "object") return fail2("Body must be a JSON object", "malformed_body");
  const b = body;
  if (b.wireVersion !== CHECK_WIRE_VERSION) {
    return fail2(
      `Unsupported wire version ${String(b.wireVersion)}; expected ${CHECK_WIRE_VERSION}`,
      "wire_version_mismatch"
    );
  }
  if (typeof b.activityId !== "string" || !UUID_RE.test(b.activityId)) {
    return fail2("activityId must be a UUID", "bad_activity_id");
  }
  if (typeof b.versionId !== "string" || !UUID_RE.test(b.versionId)) {
    return fail2("versionId must be a UUID", "bad_version_id");
  }
  return {
    ok: true,
    request: { wireVersion: CHECK_WIRE_VERSION, mode: "dol-practice-start", activityId: b.activityId, versionId: b.versionId }
  };
}
function validatePracticeCheckRequest(body, validateResponses2) {
  const fail2 = (message, code) => ({ ok: false, failure: { message, code } });
  if (body === null || typeof body !== "object") return fail2("Body must be a JSON object", "malformed_body");
  const b = body;
  if (b.wireVersion !== CHECK_WIRE_VERSION) {
    return fail2(
      `Unsupported wire version ${String(b.wireVersion)}; expected ${CHECK_WIRE_VERSION}`,
      "wire_version_mismatch"
    );
  }
  if (typeof b.sessionId !== "string" || !UUID_RE.test(b.sessionId)) {
    return fail2("sessionId must be a UUID", "bad_session_id");
  }
  if (typeof b.seq !== "number" || !Number.isInteger(b.seq) || b.seq < 1 || b.seq > MAX_SEQ) {
    return fail2("seq must be a question number", "bad_seq");
  }
  if (b.skip !== void 0 && typeof b.skip !== "boolean") {
    return fail2("skip must be a boolean", "bad_skip");
  }
  const skip = b.skip === true;
  let responses = emptySectionResponses();
  if (b.responses !== void 0 || !skip) {
    const checked = validateResponses2(b.responses);
    if (!checked.ok) return checked;
    responses = checked.responses;
  }
  if (skip && Object.values(responses).some((m) => Object.keys(m).length > 0)) {
    return fail2("A skipped question carries no answer", "bad_skip");
  }
  return {
    ok: true,
    request: {
      wireVersion: CHECK_WIRE_VERSION,
      mode: "practice",
      sessionId: b.sessionId,
      seq: b.seq,
      responses,
      ...skip ? { skip: true } : {}
    }
  };
}
function practiceServeKey(sessionId, seq) {
  return `practice:${sessionId}:${seq}`;
}
var SnapshotError = class extends Error {
};
function slotOf(row) {
  const values = row.row_values;
  if (values === null || typeof values !== "object" || Array.isArray(values) || !Object.values(values).every((v) => typeof v === "number" && Number.isFinite(v))) {
    throw new SnapshotError(`slot ${row.seq}: row values are not a map of numbers`);
  }
  let upgraded;
  try {
    upgraded = upgradeActivityDocument(row.document);
  } catch (err) {
    if (err instanceof UpgradeError) throw new SnapshotError(`slot ${row.seq}: ${err.message}`);
    throw err;
  }
  const raw = substituteSeedValues(upgraded.doc, values);
  const sections = raw.sections ?? [];
  const sectionId = sections.length === 1 ? sections[0].id : void 0;
  if (typeof sectionId !== "string") {
    throw new SnapshotError(`slot ${row.seq}: ${sections.length} sections, not 1`);
  }
  return { raw, sectionId, values };
}
function servedDocument(row, sessionId, studentId) {
  const slot = slotOf(row);
  const upgraded = upgradeActivityDocument(row.document);
  const sanitized = sanitizeActivityDocument(upgraded.doc);
  let served = applyServeShuffles(sanitized, serveSeed(practiceServeKey(sessionId, row.seq), studentId));
  served = substituteSeedValues(served, slot.values);
  const meta2 = { ...served.meta };
  delete meta2.seedVars;
  return { ...served, meta: meta2 };
}
function gradeSlot(slot, responses, sessionId, seq, studentId, servedOrderings) {
  return gradeSection({
    document: slot.raw,
    sectionId: slot.sectionId,
    responses,
    seedValues: slot.values,
    servedOrderings: servedOrderings?.({
      document: slot.raw,
      versionId: practiceServeKey(sessionId, seq),
      studentId,
      sectionId: slot.sectionId
    })
  });
}
function gradedIdsOf(slot) {
  return autoGradedIdsOf(inventorySection(slot.raw.sections[0]));
}
function answersOf(slot) {
  const inv = inventorySection(slot.raw.sections[0]);
  const blanks = {};
  for (const { keys } of inv.blankGroupsByBlock) {
    for (const key of keys) {
      const authored = key.answers[0];
      if (authored === void 0) continue;
      const answer = displaySeededEntry(authored, key.answerType, slot.values, key.tolerance > 0 ? key.tolerance : void 0);
      blanks[key.id] = { answer, ...key.unit ? { unit: key.unit } : {} };
    }
  }
  const choices = {};
  for (const mc of inv.multipleChoice) choices[mc.blockId] = [...mc.correctIds];
  return { blanks, choices };
}
function resultOf(slot, graded, stored) {
  const verdicts = stored.verdicts !== null && typeof stored.verdicts === "object" && !Array.isArray(stored.verdicts) ? stored.verdicts : {};
  return {
    correct: stored.correct,
    skipped: stored.skipped,
    items: verdicts,
    solutions: graded.solutions,
    answers: answersOf(slot)
  };
}
function createPracticeHandlers(deps) {
  const { practice, cors } = deps;
  async function handlePracticeStart(req, authHeader, body) {
    const validated = validatePracticeStartRequest(body);
    if (!validated.ok) {
      return cors.errorResponse(req, 400, validated.failure.message, { code: validated.failure.code });
    }
    const { classId, start } = validated.request;
    const { data, error: error2, status: httpStatus } = await practice.startMixedSession(authHeader, classId, start);
    if (error2) {
      const failure2 = rpcFailure("check-activity start_mixed_session", error2, httpStatus);
      return cors.errorResponse(req, failure2.status, failure2.message);
    }
    const out = data;
    const STATES = ["resume", "ready", "started", "nothing_taught", "nothing_due", "done_today"];
    if (!out || !STATES.includes(out.state)) {
      console.error("[check-activity] start_mixed_session returned an unknown shape");
      return cors.errorResponse(req, 500, "Could not start practice", { code: "practice_start_failed" });
    }
    const head = {
      wireVersion: CHECK_WIRE_VERSION,
      state: out.state,
      doneToday: out.done_today ?? 0,
      graded: out.graded === true,
      itemsPerSession: out.items_per_session ?? 0,
      // 0091: present only on a review day, so a pre-0091 shape is unchanged.
      ...out.review === true ? { review: true, capacity: out.capacity ?? 0, thin: out.thin === true } : {}
    };
    if (!out.session) {
      return cors.jsonResponse(req, { ...head, ...out.state === "ready" ? { planned: out.planned ?? 0 } : {} });
    }
    const studentId = jwtSub(authHeader);
    if (!studentId) {
      console.error("[check-activity] authorized practice start carried no sub claim");
      return cors.errorResponse(req, 500, "Could not identify the student");
    }
    const s = out.session;
    const items = await serveItems(req, s.session_id, s.items, studentId, mixedPorts);
    if (items instanceof Response) return items;
    const session = {
      sessionId: s.session_id,
      practiceDay: s.practice_day,
      planned: s.planned,
      graded: s.graded,
      scoreRight: s.score_right,
      scoreAnswered: s.score_answered,
      finished: s.finished,
      ...s.review === true ? { review: true } : {},
      items
    };
    return cors.jsonResponse(req, { ...head, session });
  }
  const mixedPorts = {
    label: "mixed_item_for_check",
    retries: true,
    itemForCheck: (a, s, q) => practice.mixedItemForCheck(a, s, q),
    readSnapshots: (s, q) => practice.readSnapshots(s, q),
    readAttempts: (s) => practice.readAttempts(s),
    recordAttempt: (args) => practice.recordAttempt(args)
  };
  const dolPorts = {
    label: "dol_practice_item_for_check",
    retries: false,
    itemForCheck: (a, s, q) => practice.dolItemForCheck(a, s, q),
    readSnapshots: (s, q) => practice.readDolSnapshots(s, q),
    readAttempts: (s) => practice.readDolAttempts(s),
    recordAttempt: (args) => practice.recordDolAttempt(args)
  };
  async function serveItems(req, sessionId, planned, studentId, ports) {
    const [snaps, tries] = await Promise.all([ports.readSnapshots(sessionId), ports.readAttempts(sessionId)]);
    if (snaps.error || !snaps.data || tries.error || !tries.data) {
      console.error("[check-activity] practice snapshot read failed:", snaps.error ?? tries.error);
      return cors.errorResponse(req, 500, "Could not load practice", { code: "practice_read_failed" });
    }
    const bySeq = new Map(snaps.data.map((r) => [r.seq, r]));
    const tried = new Map(tries.data.map((a) => [a.seq, a]));
    const items = [];
    try {
      for (const slotPlan of planned) {
        const row = bySeq.get(slotPlan.seq);
        if (!row) throw new SnapshotError(`slot ${slotPlan.seq}: no snapshot`);
        const served = {
          seq: slotPlan.seq,
          document: servedDocument(row, sessionId, studentId),
          ...typeof slotPlan.retry_of === "number" ? { retryOf: slotPlan.retry_of } : {}
        };
        const attempt = tried.get(slotPlan.seq);
        if (attempt) {
          const slot = slotOf(row);
          const graded = gradeSlot(slot, emptySectionResponses(), sessionId, slotPlan.seq, studentId, deps.servedOrderings);
          served.result = resultOf(slot, graded, attempt);
        }
        items.push(served);
      }
    } catch (err) {
      if (!(err instanceof SnapshotError)) throw err;
      console.error("[check-activity] practice snapshot cannot be served:", err.message);
      return cors.errorResponse(req, 500, "This practice question is broken", { code: "malformed_document" });
    }
    return items;
  }
  async function handleDolPracticeStart(req, authHeader, body) {
    const validated = validateDolPracticeStartRequest(body);
    if (!validated.ok) {
      return cors.errorResponse(req, 400, validated.failure.message, { code: validated.failure.code });
    }
    const { activityId, versionId } = validated.request;
    const { data, error: error2, status: httpStatus } = await practice.startDolPractice(authHeader, activityId, versionId);
    if (error2) {
      const failure2 = rpcFailure("check-activity start_dol_practice", error2, httpStatus);
      return cors.errorResponse(req, failure2.status, failure2.message);
    }
    const out = data;
    const STATES = ["resume", "started", "nothing_to_practise"];
    if (!out || !STATES.includes(out.state)) {
      console.error("[check-activity] start_dol_practice returned an unknown shape");
      return cors.errorResponse(req, 500, "Could not start practice", { code: "practice_start_failed" });
    }
    const head = { wireVersion: CHECK_WIRE_VERSION, state: out.state };
    if (!out.session) return cors.jsonResponse(req, head);
    const studentId = jwtSub(authHeader);
    if (!studentId) {
      console.error("[check-activity] authorized DoL practice start carried no sub claim");
      return cors.errorResponse(req, 500, "Could not identify the student");
    }
    const items = await serveItems(req, out.session.session_id, out.session.items, studentId, dolPorts);
    if (items instanceof Response) return items;
    const session = {
      sessionId: out.session.session_id,
      planned: out.session.planned,
      finished: out.session.finished,
      items
    };
    return cors.jsonResponse(req, { ...head, session });
  }
  async function handlePracticeCheck(req, authHeader, body, validateResponses2, ports = mixedPorts) {
    const validated = validatePracticeCheckRequest(body, validateResponses2);
    if (!validated.ok) {
      return cors.errorResponse(req, 400, validated.failure.message, { code: validated.failure.code });
    }
    const { sessionId, seq } = validated.request;
    let { responses } = validated.request;
    const skip = validated.request.skip === true;
    const { data, error: error2, status: httpStatus } = await ports.itemForCheck(authHeader, sessionId, seq);
    if (error2) {
      const failure2 = rpcFailure(`check-activity ${ports.label}`, error2, httpStatus);
      return cors.errorResponse(req, failure2.status, failure2.message);
    }
    const auth = data;
    const studentId = jwtSub(authHeader);
    if (!auth || typeof auth.replay !== "boolean") return cors.errorResponse(req, 404, "Not available");
    if (!studentId) {
      console.error("[check-activity] authorized practice check carried no sub claim");
      return cors.errorResponse(req, 500, "Could not identify the student");
    }
    if (auth.student_id !== studentId) return cors.errorResponse(req, 404, "Not available");
    const snap = await ports.readSnapshots(sessionId, seq);
    const row = snap.data?.find((r) => r.seq === seq);
    if (snap.error || !row) {
      console.error("[check-activity] practice snapshot read failed:", snap.error);
      return cors.errorResponse(req, 500, "Could not load this question", { code: "practice_read_failed" });
    }
    let slot;
    try {
      slot = slotOf(row);
    } catch (err) {
      if (!(err instanceof SnapshotError)) throw err;
      console.error("[check-activity] practice snapshot cannot be graded:", err.message);
      return cors.errorResponse(req, 500, "This practice question is broken", { code: "malformed_document" });
    }
    const retryFor = async (retrySeq) => {
      if (!ports.retries) return void 0;
      const all = await ports.readSnapshots(sessionId);
      if (all.error || !all.data) {
        console.error("[check-activity] re-try read failed:", all.error);
        return void 0;
      }
      const rows = all.data;
      const hit = typeof retrySeq === "number" ? rows.find((r) => r.seq === retrySeq) : rows.find((r) => r.retry_of === seq);
      if (!hit || hit.retry_of !== seq) return void 0;
      const pos = (r) => Number(r.position ?? r.seq);
      const earlier = (r) => pos(r) < pos(hit) || pos(r) === pos(hit) && r.seq < hit.seq;
      const before = rows.filter((r) => r.seq !== hit.seq && earlier(r)).sort((a, b) => pos(b) - pos(a) || b.seq - a.seq)[0];
      try {
        return {
          item: { seq: hit.seq, retryOf: seq, document: servedDocument(hit, sessionId, studentId) },
          afterSeq: before?.seq ?? seq
        };
      } catch (err) {
        if (!(err instanceof SnapshotError)) throw err;
        console.error("[check-activity] re-try snapshot cannot be served:", err.message);
        return void 0;
      }
    };
    const respond = (stored, replayed, retry2) => {
      const solutionsOnly = gradeSlot(slot, emptySectionResponses(), sessionId, seq, studentId, deps.servedOrderings);
      return cors.jsonResponse(req, {
        wireVersion: CHECK_WIRE_VERSION,
        seq,
        replayed,
        ...resultOf(slot, solutionsOnly, stored),
        ...retry2 ? { retry: retry2 } : {}
      });
    };
    if (auth.replay) {
      const stored = { correct: auth.correct === true, skipped: auth.skipped === true, verdicts: auth.verdicts };
      const retry2 = !stored.correct && !stored.skipped ? await retryFor(void 0) : void 0;
      return respond(stored, true, retry2);
    }
    let verdicts = {};
    let correct = false;
    if (!skip) {
      let graded;
      try {
        responses = responsesInSection(slot.raw, slot.sectionId, responses) ?? responses;
        graded = gradeSlot(slot, responses, sessionId, seq, studentId, deps.servedOrderings);
      } catch (err) {
        console.error("[check-activity] practice grading failed", JSON.stringify({ sessionId, seq }), err);
        return cors.errorResponse(req, 500, "Could not check this question", { code: "grading_failed" });
      }
      verdicts = graded.items;
      const ids = gradedIdsOf(slot);
      if (!ids.some((id) => verdicts[id] !== void 0)) {
        return cors.errorResponse(req, 400, "Answer the question, or skip it", { code: "nothing_answered" });
      }
      correct = ids.length > 0 && ids.every((id) => verdicts[id]?.verdict === "correct");
    }
    const { data: recorded, error: recordError } = await ports.recordAttempt({
      studentId,
      sessionId,
      seq,
      correct,
      skipped: skip,
      responses,
      verdicts
    });
    if (recordError || !recorded) {
      const msg = recordError?.message ?? "";
      if (msg.includes("refused")) return cors.errorResponse(req, 404, "Not available");
      console.error("[check-activity] practice attempt record failed:", recordError);
      return cors.errorResponse(req, 500, "Could not save this answer", { code: "record_failed" });
    }
    const retry = recorded.correct || recorded.skipped ? void 0 : recorded.replayed ? await retryFor(void 0) : typeof recorded.retry_seq === "number" ? await retryFor(recorded.retry_seq) : void 0;
    return respond(
      { correct: recorded.correct, skipped: recorded.skipped, verdicts: recorded.verdicts },
      recorded.replayed,
      retry
    );
  }
  function handleDolPracticeCheck(req, authHeader, body, validateResponses2) {
    return handlePracticeCheck(req, authHeader, body, validateResponses2, dolPorts);
  }
  return { handlePracticeStart, handlePracticeCheck, handleDolPracticeStart, handleDolPracticeCheck };
}

// packages/viewer/src/server/video-pause-handler.ts
function findPauseTarget(doc, blockId) {
  for (const section of doc.sections) {
    const blocks = section.rows.flatMap((row) => row.columns.flatMap((column) => column.blocks));
    for (const video of blocks.filter((block) => block.type === "video")) {
      if (!clipIsPlaced(section, video, doc.meta ?? {})) continue;
      const index = videoPauseTargets(section, video).findIndex((block) => block.id === blockId);
      if (index >= 0 && index < video.pauses.length) return { sectionId: section.id, videoId: video.id };
    }
  }
  return null;
}
function blockIn(doc, sectionId, blockId) {
  const section = doc.sections.find((s) => s.id === sectionId);
  return section?.rows.flatMap((row) => row.columns.flatMap((column) => column.blocks)).find((block) => block.id === blockId);
}
function createVideoPauseHandler(deps) {
  const { db, cors } = deps;
  return async function handleVideoPause(req, authHeader, body, validateResponses2) {
    const b = body;
    if (b.wireVersion !== CHECK_WIRE_VERSION) {
      return cors.errorResponse(req, 400, "Unsupported wire version", { code: "wire_version_mismatch" });
    }
    for (const key of ["activityId", "versionId", "blockId"]) {
      if (typeof b[key] !== "string" || !UUID_RE.test(b[key])) {
        return cors.errorResponse(req, 400, `${key} must be a UUID`, { code: "bad_request" });
      }
    }
    const [activityId, versionId, blockId] = [b.activityId, b.versionId, b.blockId];
    const checked = validateResponses2(b.responses);
    if (!checked.ok) {
      return cors.errorResponse(req, 400, checked.failure.message, { code: checked.failure.code });
    }
    const {
      data: version2,
      error: authError,
      status: authHttpStatus
    } = await db.versionForCheck(authHeader, activityId, versionId);
    if (authError) {
      const failure2 = rpcFailure("check-activity pause", authError, authHttpStatus);
      return cors.errorResponse(req, failure2.status, failure2.message);
    }
    if (!version2) return cors.errorResponse(req, 404, "Not available");
    const studentId = jwtSub(authHeader);
    if (!studentId) return cors.errorResponse(req, 500, "Could not identify the student");
    const { data: row, error: readError } = await db.readVersion(versionId);
    if (readError || !row) {
      console.error("[check-activity] pause version read failed:", readError);
      return cors.errorResponse(req, 500, "Could not load the activity");
    }
    let doc;
    try {
      doc = upgradeActivityDocument(row.content).doc;
    } catch (err) {
      if (err instanceof UpgradeError) return cors.errorResponse(req, 500, "Could not load the activity");
      throw err;
    }
    const target = findPauseTarget(doc, blockId);
    if (!target) return cors.errorResponse(req, 404, "Not available");
    const { data: source, error: sourceError } = await db.videoSource(authHeader, activityId, versionId, target.videoId);
    if (sourceError || !source || source.length === 0) {
      if (sourceError) console.error("[check-activity] pause gate error:", sourceError);
      return cors.errorResponse(req, 404, "Not available");
    }
    const ctx = seedContextFor(doc, versionId, studentId, target.sectionId, 1);
    const block = blockIn(ctx.doc, target.sectionId, blockId);
    const alone = {
      ...ctx.doc,
      // The real section's `dol` marker rides along, so a pause question in
      // a DoL gets no hint either (author ruling 2026-11-16).
      sections: [{ id: target.sectionId, ...dolMarkerOf(ctx.doc, target.sectionId), rows: [{ columns: [{ blocks: [block] }] }] }]
    };
    let graded;
    try {
      graded = gradeSection({
        document: alone,
        sectionId: target.sectionId,
        responses: checked.responses,
        seedValues: ctx.seedValues,
        servedOrderings: deps.servedOrderings?.({
          document: ctx.doc,
          versionId,
          studentId,
          sectionId: target.sectionId
        })
      });
    } catch (err) {
      if (err instanceof PhotosMismatchError) {
        return cors.errorResponse(req, 400, "These photos don\u2019t match this question", {
          code: "bad_photos"
        });
      }
      throw err;
    }
    const respond = (result) => cors.jsonResponse(req, { wireVersion: CHECK_WIRE_VERSION, ...result });
    if (Object.keys(graded.items).length === 0) return respond({ state: "empty" });
    const correct = autoGradedIds(block).every((id) => graded.items[id]?.verdict === "correct");
    const { data: recorded, error: recordError } = await db.recordPauseTry({
      studentId,
      activityId,
      versionId,
      sectionId: target.sectionId,
      blockId,
      correct
    });
    if (recordError || !recorded) {
      if (recordError?.message?.includes("rate_limited")) {
        return cors.errorResponse(req, 429, "Too many tries", { code: "rate_limited" });
      }
      console.error("[check-activity] pause record failed:", recordError);
      return cors.errorResponse(req, 500, "Could not check that");
    }
    if (recorded.already_checked) return respond({ state: "already_checked" });
    if (correct) return respond({ state: "right" });
    const feedback = Object.values(graded.items).flatMap(
      (item) => item.verdict === "incorrect" && item.feedback ? [item.feedback] : []
    );
    return respond({ state: "wrong", feedback });
  };
}
function dolMarkerOf(doc, sectionId) {
  const section = doc.sections?.find((x) => x.id === sectionId);
  return section?.dol !== void 0 && section.dol !== null ? { dol: section.dol } : {};
}

// packages/viewer/src/server/check-activity-handler.ts
var MAX_BODY_BYTES = 256 * 1024;
var MAX_BATCH_BODY_BYTES = 1024 * 1024;
var MAX_GRAPH_POINTS = 1e3;
var MAX_GRAPH_PARTS = 50;
function isCheckKey(value) {
  return typeof value === "string" && UUID_RE.test(value);
}
var MAX_ITEMS = 500;
var MAX_FREE_TEXT_LENGTH = 1e5;
var MAX_PHOTOS_PER_BLOCK = 3;
function dolItemsWithoutHints(stored, fresh) {
  const out = {};
  for (const [id, item] of Object.entries(stored)) {
    const rest = { ...item };
    delete rest.feedback;
    const now = fresh[id]?.feedback;
    out[id] = now ? { ...rest, feedback: now } : rest;
  }
  return out;
}
function withholdSolutions(dol) {
  return !dol.passed && dol.attempts < dol.allowance;
}
function isStringRecord(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  return Object.values(value).every((v) => typeof v === "string");
}
function isStringArrayRecord(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  return Object.values(value).every(
    (v) => Array.isArray(v) && v.every((s) => typeof s === "string")
  );
}
function isNestedStringRecord(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  return Object.values(value).every(isStringRecord);
}
function countItems(responses) {
  return Object.keys(responses.blanks).length + Object.keys(responses.choices).length + Object.keys(responses.matches).length + Object.keys(responses.correspondences).length + Object.keys(responses.orderings).length + Object.keys(responses.freeText).length + Object.keys(responses.graphs).length + Object.keys(responses.photos).length;
}
var isPointList = (v) => Array.isArray(v) && v.length <= MAX_GRAPH_POINTS && v.every(
  (p) => Array.isArray(p) && p.length === 2 && typeof p[0] === "number" && typeof p[1] === "number"
);
var optional2 = (v, ok2) => v === void 0 || ok2(v);
function isGraphWorkShape(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const w = value;
  const isNum = (v) => typeof v === "number";
  const isStr = (v) => typeof v === "string";
  const isBool = (v) => typeof v === "boolean";
  return typeof w.interaction === "string" && isPointList(w.points) && optional2(w.noSolution, isBool) && optional2(w.dragged, isBool) && optional2(w.equation, isStr) && optional2(w.shape, isStr) && optional2(w.endpointStyles, (v) => Array.isArray(v) && v.length <= 2 && v.every(isStr)) && optional2(w.domain, (v) => {
    if (v === null || typeof v !== "object" || Array.isArray(v)) return false;
    const d = v;
    return optional2(d.minX, isNum) && optional2(d.maxX, isNum) && optional2(d.minStyle, isStr) && optional2(d.maxStyle, isStr);
  }) && optional2(
    w.parts,
    (v) => Array.isArray(v) && v.length <= MAX_GRAPH_PARTS && v.every((part) => {
      if (part === null || typeof part !== "object" || Array.isArray(part)) return false;
      const p = part;
      return optional2(p.points, isPointList) && optional2(p.strict, isBool) && optional2(p.side, isStr);
    })
  );
}
function isDoublyNestedStringRecord(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  return Object.values(value).every(isNestedStringRecord);
}
function validateResponses(r) {
  const fail2 = (message, code) => ({ ok: false, failure: { message, code } });
  if (r === null || typeof r !== "object" || Array.isArray(r)) {
    return fail2("responses must be an object", "bad_responses");
  }
  const raw = r;
  const responses = {
    blanks: {},
    choices: {},
    matches: {},
    correspondences: {},
    orderings: {},
    freeText: {},
    graphs: {},
    photos: {}
  };
  if (raw.blanks !== void 0) {
    if (!isStringRecord(raw.blanks)) {
      return fail2("responses.blanks must map id \u2192 string", "bad_blanks");
    }
    responses.blanks = raw.blanks;
  }
  if (raw.choices !== void 0) {
    if (!isStringArrayRecord(raw.choices)) {
      return fail2("responses.choices must map id \u2192 string[]", "bad_choices");
    }
    responses.choices = raw.choices;
  }
  if (raw.matches !== void 0) {
    if (!isNestedStringRecord(raw.matches)) {
      return fail2("responses.matches must map id \u2192 {item \u2192 target}", "bad_matches");
    }
    responses.matches = raw.matches;
  }
  if (raw.correspondences !== void 0) {
    if (!isDoublyNestedStringRecord(raw.correspondences)) {
      return fail2(
        "responses.correspondences must map id \u2192 {item \u2192 {column \u2192 target}}",
        "bad_correspondences"
      );
    }
    responses.correspondences = raw.correspondences;
  }
  if (raw.orderings !== void 0) {
    if (!isStringArrayRecord(raw.orderings)) {
      return fail2("responses.orderings must map id \u2192 string[]", "bad_orderings");
    }
    responses.orderings = raw.orderings;
  }
  if (raw.freeText !== void 0) {
    if (!isStringRecord(raw.freeText)) {
      return fail2("responses.freeText must map id \u2192 string", "bad_free_text");
    }
    for (const text of Object.values(raw.freeText)) {
      if (text.length > MAX_FREE_TEXT_LENGTH) {
        return fail2("A free-text answer is too long", "free_text_too_long");
      }
    }
    responses.freeText = raw.freeText;
  }
  if (raw.graphs !== void 0) {
    if (raw.graphs === null || typeof raw.graphs !== "object") {
      return fail2("responses.graphs must be an object", "bad_graphs");
    }
    for (const work of Object.values(raw.graphs)) {
      if (!isGraphWorkShape(work)) {
        return fail2("responses.graphs must map id \u2192 graph work", "bad_graphs");
      }
    }
    responses.graphs = raw.graphs;
  }
  if (raw.photos !== void 0) {
    const photos = raw.photos;
    if (photos === null || typeof photos !== "object" || Array.isArray(photos)) {
      return fail2("responses.photos must map id \u2192 [{ id }]", "bad_photos");
    }
    const out = {};
    for (const [blockId, refs] of Object.entries(photos)) {
      if (!Array.isArray(refs) || refs.length > MAX_PHOTOS_PER_BLOCK) {
        return fail2("responses.photos must map id \u2192 [{ id }]", "bad_photos");
      }
      const ids = [];
      for (const ref of refs) {
        const id = ref?.id;
        if (typeof id !== "string" || !UUID_RE.test(id)) {
          return fail2("a photo ref must be { id: uuid }", "bad_photos");
        }
        ids.push({ id });
      }
      out[blockId] = ids;
    }
    responses.photos = out;
  }
  if (countItems(responses) > MAX_ITEMS) {
    return fail2("Too many items in one check", "too_many_items");
  }
  return { ok: true, responses };
}
function validateCheckRequest(body) {
  const fail2 = (message, code) => ({ ok: false, failure: { message, code } });
  if (body === null || typeof body !== "object") {
    return fail2("Body must be a JSON object", "malformed_body");
  }
  const b = body;
  if (b.wireVersion !== CHECK_WIRE_VERSION) {
    return fail2(
      `Unsupported wire version ${String(b.wireVersion)}; expected ${CHECK_WIRE_VERSION}`,
      "wire_version_mismatch"
    );
  }
  if (typeof b.activityId !== "string" || !UUID_RE.test(b.activityId)) {
    return fail2("activityId must be a UUID", "bad_activity_id");
  }
  if (typeof b.versionId !== "string" || !UUID_RE.test(b.versionId)) {
    return fail2("versionId must be a UUID", "bad_version_id");
  }
  if (typeof b.sectionId !== "string" || b.sectionId.length === 0) {
    return fail2("sectionId is required", "bad_section_id");
  }
  if (!isCheckKey(b.idempotencyKey)) {
    return fail2("idempotencyKey must be a UUID", "bad_idempotency_key");
  }
  if (b.form !== void 0 && (b.form !== 1 && b.form !== 2)) {
    return fail2("form must be 1 or 2", "bad_form");
  }
  const checked = validateResponses(b.responses);
  if (!checked.ok) return checked;
  const responses = checked.responses;
  return {
    ok: true,
    request: {
      wireVersion: CHECK_WIRE_VERSION,
      activityId: b.activityId,
      versionId: b.versionId,
      sectionId: b.sectionId,
      responses,
      idempotencyKey: b.idempotencyKey,
      ...b.form === 2 ? { form: 2 } : {}
    }
  };
}
var MAX_RESTORE_SECTIONS = 200;
function validateRestoreRequest(body) {
  const fail2 = (message, code) => ({ ok: false, failure: { message, code } });
  if (body === null || typeof body !== "object") {
    return fail2("Body must be a JSON object", "malformed_body");
  }
  const b = body;
  if (b.wireVersion !== CHECK_WIRE_VERSION) {
    return fail2(
      `Unsupported wire version ${String(b.wireVersion)}; expected ${CHECK_WIRE_VERSION}`,
      "wire_version_mismatch"
    );
  }
  if (typeof b.activityId !== "string" || !UUID_RE.test(b.activityId)) {
    return fail2("activityId must be a UUID", "bad_activity_id");
  }
  if (typeof b.versionId !== "string" || !UUID_RE.test(b.versionId)) {
    return fail2("versionId must be a UUID", "bad_version_id");
  }
  if (!Array.isArray(b.sectionIds) || b.sectionIds.length === 0 || b.sectionIds.length > MAX_RESTORE_SECTIONS || !b.sectionIds.every((id) => typeof id === "string" && id.length > 0 && id.length <= 200)) {
    return fail2("sectionIds must be a non-empty list of section ids", "bad_section_ids");
  }
  return {
    ok: true,
    request: {
      wireVersion: CHECK_WIRE_VERSION,
      mode: "restore",
      activityId: b.activityId,
      versionId: b.versionId,
      sectionIds: [...new Set(b.sectionIds)]
    }
  };
}
function normalizeStoredResponses(raw) {
  const r = raw !== null && typeof raw === "object" ? raw : {};
  return { ...emptySectionResponses(), ...r };
}
function sectionCountOf(doc) {
  const sections = doc?.sections;
  return Array.isArray(sections) && sections.length > 0 ? sections.length : null;
}
function createCheckActivityHandler(deps) {
  const { db, cors } = deps;
  const practice = createPracticeHandlers({
    practice: deps.practice,
    cors,
    servedOrderings: deps.servedOrderings
  });
  const videoPause = createVideoPauseHandler({ db, cors, servedOrderings: deps.servedOrderings });
  async function handleRestore(req, authHeader, body) {
    const validated = validateRestoreRequest(body);
    if (!validated.ok) {
      return cors.errorResponse(req, 400, validated.failure.message, {
        code: validated.failure.code
      });
    }
    const request = validated.request;
    const {
      data: version2,
      error: authError,
      status: authHttpStatus
    } = await db.versionForCheck(authHeader, request.activityId, request.versionId);
    if (authError) {
      const failure2 = rpcFailure("check-activity restore", authError, authHttpStatus);
      return cors.errorResponse(req, failure2.status, failure2.message);
    }
    if (!version2) return cors.errorResponse(req, 404, "Not available");
    const studentId = jwtSub(authHeader);
    if (!studentId) {
      console.error("[check-activity] authorized restore carried no sub claim");
      return cors.errorResponse(req, 500, "Could not identify the student");
    }
    const { data: rows, error: rowsError } = await db.ownLatestChecks(
      authHeader,
      studentId,
      request.versionId,
      request.sectionIds
    );
    if (rowsError) {
      console.error("[check-activity] restore read failed:", rowsError);
      return cors.errorResponse(req, 500, "Could not load your earlier work", {
        code: "restore_failed"
      });
    }
    const latest = /* @__PURE__ */ new Map();
    for (const row of rows ?? []) {
      if (!request.sectionIds.includes(row.section_id)) continue;
      const prev = latest.get(row.section_id);
      if (!prev || row.attempt_number > prev.attempt_number) latest.set(row.section_id, row);
    }
    if (latest.size === 0) {
      return cors.jsonResponse(req, { wireVersion: CHECK_WIRE_VERSION, sections: [] });
    }
    const { data: versionRow, error: readError } = await db.readVersion(request.versionId);
    if (readError || !versionRow) {
      console.error("[check-activity] restore version read failed:", readError);
      return cors.errorResponse(req, 500, "Could not load the activity");
    }
    let upgraded;
    try {
      upgraded = upgradeActivityDocument(versionRow.content);
    } catch (err) {
      if (err instanceof UpgradeError) {
        console.error("[check-activity] restore upgrade failed:", err);
        return cors.errorResponse(req, 500, "Could not load the activity", {
          code: "upgrade_failed"
        });
      }
      throw err;
    }
    const dolSection = findDolSection(upgraded.doc);
    const sections = [];
    for (const [sectionId, row] of latest) {
      const responses = normalizeStoredResponses(row.responses);
      const isDol = dolSection !== null && dolSection.id === sectionId;
      const ctx = seedContextFor(upgraded.doc, request.versionId, studentId, sectionId, isDol ? row.attempt_number : 1);
      let graded;
      try {
        graded = gradeSection({
          document: ctx.doc,
          sectionId,
          responses,
          seedValues: ctx.seedValues,
          servedOrderings: deps.servedOrderings?.({
            document: ctx.doc,
            versionId: request.versionId,
            studentId,
            sectionId,
            ...ctx.seedKey ? { seedKey: ctx.seedKey } : {}
          })
        });
      } catch (err) {
        console.error("[check-activity] restore could not rebuild a section", sectionId, err);
        continue;
      }
      let dol;
      if (isDol) {
        const primary = dolPrimary(ctx.doc, sectionId);
        const { data: state } = await db.dolState(authHeader, {
          activityId: request.activityId,
          versionId: request.versionId,
          sectionId,
          rubricPrimary: primary?.rubric === true
        });
        dol = {
          attempts: row.attempt_number,
          allowance: dolAllowance(dolSection.dol),
          passed: state?.passed === true
        };
      }
      sections.push({
        sectionId,
        responses,
        result: {
          ...graded,
          items: isDol ? dolItemsWithoutHints(row.verdicts ?? {}, graded.items) : row.verdicts ?? {},
          ...dol ? { dol, solutions: withholdSolutions(dol) ? {} : graded.solutions } : {}
        }
      });
    }
    return cors.jsonResponse(req, { wireVersion: CHECK_WIRE_VERSION, sections });
  }
  async function handleCheckActivity(req) {
    const preflight = cors.handlePreflight(req);
    if (preflight) return preflight;
    if (req.method !== "POST") {
      return cors.errorResponse(req, 405, "Method not allowed");
    }
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return cors.errorResponse(req, 401, "Missing Authorization header");
    }
    const declared = Number(req.headers.get("content-length") ?? "0");
    if (declared > MAX_BATCH_BODY_BYTES) {
      return cors.errorResponse(req, 413, "Request too large");
    }
    const bytes = await readCappedBody(req, MAX_BATCH_BODY_BYTES);
    if (bytes === "too_big") {
      return cors.errorResponse(req, 413, "Request too large");
    }
    let body;
    try {
      body = JSON.parse(new TextDecoder().decode(bytes));
    } catch {
      return cors.errorResponse(req, 400, "Body must be valid JSON", {
        code: "malformed_body"
      });
    }
    const isBatch = body !== null && typeof body === "object" && body.mode === "batch";
    if (isBatch) return handleBatch(req, authHeader, body);
    if (bytes.byteLength > MAX_BODY_BYTES) {
      return cors.errorResponse(req, 413, "Request too large");
    }
    if (body !== null && typeof body === "object" && body.mode === "restore") {
      return handleRestore(req, authHeader, body);
    }
    const mode2 = body !== null && typeof body === "object" ? body.mode : void 0;
    if (mode2 === "practice-start") {
      return practice.handlePracticeStart(req, authHeader, body);
    }
    if (mode2 === "practice") {
      return practice.handlePracticeCheck(req, authHeader, body, validateResponses);
    }
    if (mode2 === "dol-practice-start") {
      return practice.handleDolPracticeStart(req, authHeader, body);
    }
    if (mode2 === "dol-practice") {
      return practice.handleDolPracticeCheck(req, authHeader, body, validateResponses);
    }
    if (mode2 === "video-pause") {
      return videoPause(req, authHeader, body, validateResponses);
    }
    const validated = validateCheckRequest(body);
    if (!validated.ok) {
      return cors.errorResponse(req, 400, validated.failure.message, {
        code: validated.failure.code
      });
    }
    const request = validated.request;
    const {
      data: version2,
      error: authError,
      status: authHttpStatus
    } = await db.versionForCheck(authHeader, request.activityId, request.versionId);
    if (authError) {
      const failure2 = rpcFailure("check-activity", authError, authHttpStatus);
      return cors.errorResponse(req, failure2.status, failure2.message);
    }
    if (!version2) return cors.errorResponse(req, 404, "Not available");
    const studentId = jwtSub(authHeader);
    if (!studentId) {
      console.error("[check-activity] authorized request carried no sub claim");
      return cors.errorResponse(req, 500, "Could not identify the student");
    }
    const { data: versionRow, error: readError } = await db.readVersion(
      request.versionId
    );
    if (readError || !versionRow) {
      console.error("[check-activity] version read failed:", readError);
      return cors.errorResponse(req, 500, "Could not load the activity");
    }
    let upgraded;
    try {
      upgraded = upgradeActivityDocument(versionRow.content);
    } catch (err) {
      if (err instanceof UpgradeError) {
        console.error("[check-activity] upgrade failed:", err);
        return cors.errorResponse(req, 500, "Could not load the activity", {
          code: "upgrade_failed"
        });
      }
      throw err;
    }
    const outcome = await gradeAndRecord({ request, studentId, upgraded, version: version2 });
    return outcome.ok ? cors.jsonResponse(req, outcome.body) : cors.errorResponse(req, outcome.status, outcome.message, outcome.details);
  }
  async function handleBatch(req, authHeader, body) {
    const refuse = (status, message, code) => cors.errorResponse(req, status, message, { ...code ? { code } : {}, mode: "batch" });
    const b = body;
    if (b.wireVersion !== CHECK_WIRE_VERSION) {
      return refuse(
        400,
        `Unsupported wire version ${String(b.wireVersion)}; expected ${CHECK_WIRE_VERSION}`,
        "wire_version_mismatch"
      );
    }
    if (typeof b.activityId !== "string" || !UUID_RE.test(b.activityId)) {
      return refuse(400, "activityId must be a UUID", "bad_activity_id");
    }
    if (typeof b.versionId !== "string" || !UUID_RE.test(b.versionId)) {
      return refuse(400, "versionId must be a UUID", "bad_version_id");
    }
    const checks = b.checks;
    if (!Array.isArray(checks) || checks.length < 2 || checks.length > MAX_BATCH_SECTIONS) {
      return refuse(400, `A batch carries 2 to ${MAX_BATCH_SECTIONS} sections`, "bad_batch");
    }
    const sectionIds = /* @__PURE__ */ new Set();
    const keys = /* @__PURE__ */ new Set();
    for (const entry of checks) {
      if (entry === null || typeof entry !== "object" || Array.isArray(entry)) {
        return refuse(400, "Every batch entry must be an object", "bad_batch");
      }
      const e = entry;
      if (typeof e.sectionId !== "string" || e.sectionId.length === 0) {
        return refuse(400, "Every batch entry names a section", "bad_batch");
      }
      if (sectionIds.has(e.sectionId) || typeof e.idempotencyKey === "string" && keys.has(e.idempotencyKey)) {
        return refuse(400, "A section or key appears twice in one batch", "duplicate_entry");
      }
      sectionIds.add(e.sectionId);
      if (typeof e.idempotencyKey === "string") keys.add(e.idempotencyKey);
    }
    const entries = checks.map((e, index) => {
      const sectionId = e.sectionId;
      const failed = (status, code, message) => ({
        index,
        sectionId,
        failed: { sectionId, ok: false, status, code, message }
      });
      if (new TextEncoder().encode(JSON.stringify(e)).byteLength > MAX_BODY_BYTES) {
        return failed(413, "too_large", "Request too large");
      }
      if (e.form !== void 0) {
        return failed(400, "dol_not_batchable", "The DoL is checked on its own");
      }
      const v = validateCheckRequest({
        wireVersion: CHECK_WIRE_VERSION,
        activityId: b.activityId,
        versionId: b.versionId,
        sectionId,
        idempotencyKey: e.idempotencyKey,
        responses: e.responses
      });
      return v.ok ? { index, sectionId, request: v.request } : failed(400, v.failure.code, v.failure.message);
    });
    const {
      data: version2,
      error: authError,
      status: authHttpStatus
    } = await db.versionForCheck(authHeader, b.activityId, b.versionId);
    if (authError) {
      const failure2 = rpcFailure("check-activity batch", authError, authHttpStatus);
      return refuse(failure2.status, failure2.message);
    }
    if (!version2) return refuse(404, "Not available");
    const studentId = jwtSub(authHeader);
    if (!studentId) {
      console.error("[check-activity] authorized batch carried no sub claim");
      return refuse(500, "Could not identify the student");
    }
    const { data: versionRow, error: readError } = await db.readVersion(b.versionId);
    if (readError || !versionRow) {
      console.error("[check-activity] batch version read failed:", readError);
      return refuse(500, "Could not load the activity");
    }
    let upgraded;
    try {
      upgraded = upgradeActivityDocument(versionRow.content);
    } catch (err) {
      if (err instanceof UpgradeError) {
        console.error("[check-activity] batch upgrade failed:", err);
        return refuse(500, "Could not load the activity", "upgrade_failed");
      }
      throw err;
    }
    const dolId = findDolSection(upgraded.doc)?.id;
    const order = new Map(
      (upgraded.doc.sections ?? []).map((sec, i) => [sec.id, i])
    );
    const results = new Array(entries.length);
    const runnable = entries.filter((e) => "request" in e).sort((x, y) => (order.get(x.sectionId) ?? Infinity) - (order.get(y.sectionId) ?? Infinity));
    for (const e of entries) if ("failed" in e) results[e.index] = e.failed;
    for (const e of runnable) {
      if (e.sectionId === dolId) {
        results[e.index] = {
          sectionId: e.sectionId,
          ok: false,
          status: 400,
          code: "dol_not_batchable",
          message: "The DoL is checked on its own"
        };
        continue;
      }
      let outcome;
      try {
        outcome = await gradeAndRecord({ request: e.request, studentId, upgraded, version: version2 });
      } catch (err) {
        console.error("[check-activity] batch section threw", e.sectionId, err);
        outcome = { ok: false, status: 500, message: "Could not check this section", details: { code: "internal" } };
      }
      results[e.index] = outcome.ok ? { sectionId: e.sectionId, ok: true, result: outcome.body } : {
        sectionId: e.sectionId,
        ok: false,
        status: outcome.status,
        code: typeof outcome.details?.code === "string" ? outcome.details.code : "",
        message: outcome.message
      };
    }
    return cors.jsonResponse(req, { wireVersion: CHECK_WIRE_VERSION, mode: "batch", results });
  }
  async function gradeAndRecord(args) {
    const { request, studentId, upgraded, version: version2 } = args;
    const idempotencyKey = request.idempotencyKey ?? null;
    const fail2 = (status, message, details) => ({
      ok: false,
      status,
      message,
      ...details ? { details } : {}
    });
    const ok2 = (body) => ({ ok: true, body });
    const form = request.form ?? 1;
    const ctx = seedContextFor(upgraded.doc, request.versionId, studentId, request.sectionId, form);
    const gradedDoc = ctx.doc;
    const seedValues = ctx.seedValues;
    const dolSection = findDolSection(upgraded.doc);
    const isDol = dolSection !== null && dolSection.id === request.sectionId;
    let result;
    let responses;
    try {
      responses = responsesInSection(gradedDoc, request.sectionId, request.responses) ?? request.responses;
      result = gradeSection({
        document: gradedDoc,
        sectionId: request.sectionId,
        responses,
        seedValues,
        servedOrderings: deps.servedOrderings?.({
          document: gradedDoc,
          versionId: request.versionId,
          studentId,
          sectionId: request.sectionId,
          ...ctx.seedKey ? { seedKey: ctx.seedKey } : {}
        })
      });
    } catch (err) {
      if (err instanceof SectionNotFoundError) {
        return fail2(400, "Unknown section", {
          code: "unknown_section"
        });
      }
      if (err instanceof PhotosMismatchError) {
        return fail2(400, "These photos don\u2019t match this section", {
          code: "bad_photos"
        });
      }
      if (err instanceof MalformedDocumentError) {
        console.error(
          "[check-activity] malformed document",
          JSON.stringify({
            activityId: request.activityId,
            versionId: request.versionId,
            sectionId: request.sectionId,
            problems: err.problems
          })
        );
        return fail2(500, "This activity\u2019s content is broken", {
          code: "malformed_document"
        });
      }
      console.error(
        "[check-activity] grading failed",
        JSON.stringify({
          activityId: request.activityId,
          versionId: request.versionId,
          sectionId: request.sectionId,
          itemCount: countItems(request.responses)
        }),
        err
      );
      return fail2(500, "Could not check this section", {
        code: "grading_failed"
      });
    }
    const locked = !isDol && upgraded.doc.meta?.submissionMode === "locked";
    const primary = isDol ? dolPrimary(gradedDoc, request.sectionId) : null;
    const allowance = isDol ? dolAllowance(dolSection.dol) : 1;
    const { data: recorded, error: recordError } = await db.recordCheck({
      studentId,
      activityId: request.activityId,
      versionId: request.versionId,
      sectionId: request.sectionId,
      responses,
      verdicts: result.items,
      idempotencyKey,
      locked,
      sectionTotal: sectionCountOf(upgraded.doc),
      ...isDol ? {
        dol: {
          maxAttempts: allowance,
          expectedAttempt: form,
          rubricPrimary: primary?.rubric === true,
          primaryCorrect: primaryCorrect(primary, result.items)
        }
      } : {}
    });
    if (recordError) {
      const msg = recordError.message ?? "";
      if (msg.includes("section_locked")) {
        return fail2(409, "This section is already checked and locked", {
          code: "section_locked"
        });
      }
      if (msg.includes("rate_limited")) {
        return fail2(429, "Too many checks \u2014 slow down", {
          code: "rate_limited"
        });
      }
      if (msg.includes("dol_form_stale")) {
        return fail2(409, "This check has changed \u2014 reload the page", {
          code: "dol_form_stale"
        });
      }
      if (msg.includes("photos_off")) {
        return fail2(409, "Photo answers are turned off", {
          code: "photos_off"
        });
      }
      if (msg.includes("photo_not_uploaded")) {
        return fail2(409, "A photo hasn\u2019t finished uploading", {
          code: "photo_not_uploaded"
        });
      }
      if (msg.includes("photo_not_yours") || msg.includes("bad_photos")) {
        return fail2(400, "These photos can\u2019t be handed in here", {
          code: "bad_photos"
        });
      }
      if (msg.includes("dol_retake_not_yet")) {
        return fail2(409, "Your retake isn\u2019t open yet", {
          code: "dol_retake_not_yet"
        });
      }
      console.error("[check-activity] record_check failed:", recordError);
      return fail2(500, "Could not save this check", {
        code: "record_failed"
      });
    }
    const items = recorded?.replayed && recorded.verdicts ? isDol ? dolItemsWithoutHints(recorded.verdicts, result.items) : recorded.verdicts : result.items;
    let itemsOut = items;
    if (Object.keys(request.responses.photos).length > 0 && recorded?.check_id && db.checkPhotos) {
      const { data: row } = await db.checkPhotos(recorded.check_id).catch(() => ({ data: null }));
      const stored = row?.responses?.photos ?? {};
      for (const [blockId, refs] of Object.entries(stored)) {
        const gone = (Array.isArray(refs) ? refs : []).filter((r) => r?.removed === true && typeof r.id === "string").map((r) => r.id);
        if (gone.length > 0 && itemsOut[blockId]) {
          itemsOut = { ...itemsOut, [blockId]: { ...itemsOut[blockId], removedPhotos: gone } };
        }
      }
    }
    const attempts = recorded?.attempt_number ?? form;
    const passed = recorded?.dol_passed === true;
    const dolState = isDol ? { attempts, allowance, passed } : void 0;
    return ok2({
      ...result,
      ...dolState ? { dol: dolState, solutions: withholdSolutions(dolState) ? {} : result.solutions } : {},
      items: itemsOut,
      attemptNumber: recorded?.attempt_number,
      // The stale-version advisory (ruling S4-T5): the student keeps working
      // against the version they were served — a mid-period republish never
      // breaks a check — and the client offers a non-destructive reload.
      ...version2.is_current ? {} : { currentVersionId: version2.current_version_id }
    });
  }
  return async function handleCheckActivityGuarded(req) {
    try {
      return await handleCheckActivity(req);
    } catch (err) {
      console.error("[check-activity] unhandled error", err);
      return cors.errorResponse(req, 500, "Could not check this section", { code: "internal" });
    }
  };
}

// packages/viewer/src/server/grading/servedOrder.ts
function computeServedOrderings(document, sectionId, versionId, studentId, seedKey) {
  const shuffled = applyServeShuffles(
    document,
    seedKey ?? serveSeed(versionId, studentId)
  );
  const out = {};
  const section = (shuffled.sections ?? []).find((s) => s.id === sectionId);
  if (!section) return out;
  const visit2 = (block) => {
    if (block.type === "ordering" && Array.isArray(block.items)) {
      out[String(block.id)] = block.items.map(
        (i) => String(i.id)
      );
    }
    for (const value of Object.values(block)) {
      if (!Array.isArray(value)) continue;
      for (const child of value) {
        if (child !== null && typeof child === "object" && typeof child.type === "string" && typeof child.id === "string") {
          visit2(child);
        }
      }
    }
  };
  for (const row of section.rows ?? []) {
    for (const column of row.columns ?? []) {
      for (const block of column.blocks ?? []) {
        visit2(block);
      }
    }
  }
  return out;
}

// packages/viewer/src/server/restClient.ts
var REQUEST_TIMEOUT_MS = 15e3;
function isTimeout(e) {
  return e?.name === "TimeoutError";
}
var OBJECT = "application/vnd.pgrst.object+json";
var MAX_RETRIES = 3;
var RETRY_STATUS = /* @__PURE__ */ new Set([503, 520]);
var tooMany = (n) => ({
  code: "PGRST116",
  details: `Results contain ${n} rows, ${OBJECT} requires 1 row`,
  hint: null,
  message: "JSON object requested, multiple (or no) rows returned"
});
function networkError(e) {
  const err = e;
  return { message: `${err?.name ?? "FetchError"}: ${err?.message ?? String(e)}`, details: "", hint: "", code: "" };
}
var sleepFor = (ms) => new Promise((r) => setTimeout(r, ms));
function createRestClient(config2) {
  const base = `${config2.url.replace(/\/+$/, "")}/rest/v1`;
  const doFetch = config2.fetch ?? fetch;
  const sleep = config2.sleep ?? sleepFor;
  const timeoutMs = config2.timeoutMs ?? REQUEST_TIMEOUT_MS;
  async function send(method, path, opts = {}) {
    const headers = { apikey: config2.apikey, Authorization: config2.authorization };
    if (method === "GET") headers["Accept-Profile"] = "public";
    else {
      headers["Content-Profile"] = "public";
      headers["Content-Type"] = "application/json";
    }
    if (opts.accept) headers.Accept = opts.accept;
    if (opts.prefer) headers.Prefer = opts.prefer;
    const payload = opts.body !== void 0 ? JSON.stringify(opts.body) : void 0;
    let res;
    for (let attempt = 0; ; attempt++) {
      const init = { method, headers, signal: AbortSignal.timeout(timeoutMs) };
      if (payload !== void 0) init.body = payload;
      try {
        res = await doFetch(`${base}${path}`, init);
      } catch (e) {
        if (method === "GET" && attempt < MAX_RETRIES && !isTimeout(e)) {
          await sleep(Math.min(1e3 * 2 ** attempt, 3e4));
          continue;
        }
        return { data: null, error: networkError(e), status: 0 };
      }
      if (method === "GET" && attempt < MAX_RETRIES && RETRY_STATUS.has(res.status)) {
        await res.text();
        const after = res.headers.get("Retry-After");
        await sleep(after !== null ? Math.max(0, parseInt(after, 10) || 0) * 1e3 : Math.min(1e3 * 2 ** attempt, 3e4));
        continue;
      }
      break;
    }
    let body;
    try {
      body = await res.text();
    } catch (e) {
      return { data: null, error: networkError(e), status: 0 };
    }
    if (!res.ok) {
      let error2;
      try {
        error2 = JSON.parse(body);
      } catch {
        if (res.status === 404 && body === "") return { data: null, error: null, status: 204 };
        return { data: null, error: { message: body }, status: res.status };
      }
      if (Array.isArray(error2) && res.status === 404) return { data: [], error: null, status: 200 };
      return { data: null, error: error2, status: res.status };
    }
    let data;
    try {
      data = body === "" ? null : JSON.parse(body);
    } catch (e) {
      return { data: null, error: networkError(e), status: 0 };
    }
    if (opts.maybeSingle && Array.isArray(data)) {
      if (data.length > 1) return { data: null, error: tooMany(data.length), status: 406 };
      data = data.length === 1 ? data[0] : null;
    }
    return { data, error: null, status: res.status };
  }
  const query = (filters, extra = {}) => {
    const p = new URLSearchParams(extra);
    for (const [column, op, value] of filters) p.append(column, `${op}.${value}`);
    const s = p.toString();
    return s ? `?${s}` : "";
  };
  return {
    rpc(fn, ...args) {
      const path = `/rpc/${fn}`;
      const body = args[0] ?? {};
      const call = (accept, maybeSingle) => send("POST", path, { body, accept, maybeSingle });
      return {
        then(onFulfilled, onRejected) {
          return call().then(onFulfilled, onRejected);
        },
        single: () => call(OBJECT),
        maybeSingle: () => call(void 0, true)
      };
    },
    select(table, columns, filters, options = {}) {
      const extra = { select: columns.replace(/\s+/g, "") };
      if (options.order) extra.order = options.order;
      return send("GET", `/${table}${query(filters, extra)}`, { maybeSingle: options.maybeSingle });
    },
    upsert(table, row, onConflict) {
      return send("POST", `/${table}${query([], { on_conflict: onConflict })}`, {
        body: row,
        prefer: "resolution=merge-duplicates"
      });
    },
    delete(table, filters) {
      return send("DELETE", `/${table}${query(filters)}`);
    }
  };
}
export {
  CHECK_WIRE_VERSION,
  PhotosMismatchError,
  SectionNotFoundError,
  computeServedOrderings,
  createCheckActivityHandler,
  createRestClient,
  gradeSection,
  validateCheckRequest,
  validateRestoreRequest
};
