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
function $constructor(name, initializer2, proto, params) {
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
    } else if (inst._zod.traits.has(name)) {
      return;
    }
    inst._zod.traits.add(name);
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
  Object.defineProperty(Definition, "name", { value: name });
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
      return inst?._zod?.traits?.has(name);
    }
  });
  Object.defineProperty(_, "name", { value: name });
  return _;
}
var $ZodAsyncError = class extends Error {
  constructor() {
    super(`Encountered Promise during synchronous parse. Use .parseAsync() instead.`);
  }
};
var $ZodEncodeError = class extends Error {
  constructor(name) {
    super(`Encountered unidirectional transform during encode: ${name}`);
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
  const isObject2 = isObject;
  const catchall = def.catchall;
  let value;
  const memo = globalConfig.memoizer;
  memo?.attach(inst);
  inst._zod.parse = (payload, ctx) => {
    value ?? (value = _normalized.value);
    const input = payload.value;
    if (!isObject2(input)) {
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
  const map = /* @__PURE__ */ new Map();
  for (const option of def.options) {
    const values = option._zod.propValues?.[def.discriminator];
    if (!values || values.size === 0)
      throw new Error(`Invalid discriminated union option at index "${def.options.indexOf(option)}"`);
    for (const value of values) {
      if (map.has(value)) {
        if (value !== void 0)
          throw new Error(`Duplicate discriminator value "${String(value)}"`);
        map.set(value, null);
      } else {
        map.set(value, option);
      }
    }
  }
  return map;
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
function censusKeyOf(block) {
  const entry = blockRegistry[block.type];
  if ("interaction" in block && entry.variants) {
    return `${entry.analyticsKey}.${block.interaction.type}`;
  }
  return entry.analyticsKey;
}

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
function sanitizeBlock(block) {
  const clone2 = structuredClone(block);
  sanitizeBlockMut(clone2);
  return clone2;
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
  const clone2 = structuredClone(doc);
  for (const section of clone2.sections) {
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
  const panel = clone2.referencePanel;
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
  delete clone2.teacherGuide;
  stripInBandSecrets(clone2);
  return clone2;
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
  const clone2 = structuredClone(doc);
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
  for (const section of clone2.sections) {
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
  return clone2;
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
function bad(value, ok) {
  return value !== void 0 && !ok(value);
}
var isString = (v) => typeof v === "string";
var isNumber = (v) => typeof v === "number";
var isBoolean = (v) => typeof v === "boolean";
var isArrayV = (v) => Array.isArray(v);
var isPlainObject2 = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
function checkItemIds(items, blockId, problems) {
  for (const item of items) {
    if (!isPlainObject2(item)) {
      problems.push(`block ${blockId}: an item entry that is not an object`);
    } else if (typeof item.id !== "string") {
      problems.push(`block ${blockId}: an item without a string id`);
    }
  }
}
function checkKeyFields(node, where, problems, forPrompt) {
  if (bad(node.answer, isString)) {
    problems.push(`${where}: answer is not a string`);
  }
  if (bad(node.acceptableAnswers, isArrayV)) {
    problems.push(`${where}: acceptableAnswers is not an array`);
  } else if (Array.isArray(node.acceptableAnswers)) {
    if (!node.acceptableAnswers.every(isString)) {
      problems.push(`${where}: acceptableAnswers has a non-string entry`);
    }
  }
  if (bad(node.answerType, (v) => ANSWER_TYPES.has(v))) {
    problems.push(`${where}: answerType is outside the vocabulary`);
  }
  if (bad(node.tolerance, isNumber)) {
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
  if (bad(node.interchangeableWithPrevious, isBoolean)) {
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
  if (bad(block.id, isString)) {
    problems.push(`a block whose id is not a string (${JSON.stringify(block.id)})`);
  }
  if (bad(block.type, isString)) {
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
          if (!isPlainObject2(c)) {
            problems.push(`block ${id}: a choice entry that is not an object`);
            continue;
          }
          const choice = c;
          if (typeof choice.id !== "string") {
            problems.push(`block ${id}: a choice without a string id`);
          }
          if (bad(choice.correct, isBoolean)) {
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
      if (bad(block.key, isPlainObject2)) {
        problems.push(`block ${id}: key is not an object`);
      } else if (isPlainObject2(block.key)) {
        if (!Object.values(block.key).every(isString)) {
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
      if (bad(block.key, isPlainObject2)) {
        problems.push(`block ${id}: key is not an object`);
      } else if (isPlainObject2(block.key)) {
        for (const row of Object.values(block.key)) {
          if (!isPlainObject2(row)) {
            problems.push(`block ${id}: key has a non-object row`);
            break;
          }
          if (!Object.values(row).every(isString)) {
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
          if (!isPlainObject2(row)) {
            problems.push(`block ${id}: a row that is not an object`);
            continue;
          }
          const cells = row.cells;
          if (bad(cells, isArrayV)) {
            problems.push(`block ${id}: a row whose cells is not an array`);
            continue;
          }
          for (const cell of Array.isArray(cells) ? cells : []) {
            if (!isPlainObject2(cell)) {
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
    if (!isPlainObject2(row)) {
      problems.push("section: a row that is not an object");
      continue;
    }
    if (bad(row.columns, isArrayV)) {
      problems.push("section: a row whose columns is not an array");
    }
    for (const column of Array.isArray(row.columns) ? row.columns : []) {
      if (!isPlainObject2(column)) {
        problems.push("section: a column that is not an object");
        continue;
      }
      if (bad(column.blocks, isArrayV)) {
        problems.push("section: a column whose blocks is not an array");
      }
      for (const block of Array.isArray(column.blocks) ? column.blocks : []) {
        if (!isPlainObject2(block)) {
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

// packages/viewer/src/census/census.ts
var UNKNOWN_CENSUS_KEY = "_unknown";
function safeCensusKey(block) {
  const type = block.type;
  if (typeof type !== "string" || !(type in blockRegistry)) {
    return UNKNOWN_CENSUS_KEY;
  }
  return censusKeyOf(block);
}
function visitDeep(block, visit2) {
  visit2(block);
  for (const child of childBlocksOf(block)) {
    visitDeep(child, visit2);
  }
}
function eachBlock(doc, visit2) {
  for (const section of doc.sections ?? []) {
    for (const row of section.rows ?? []) {
      for (const column of row.columns ?? []) {
        for (const block of column.blocks ?? []) visitDeep(block, visit2);
      }
    }
  }
  for (const block of doc.referencePanel?.blocks ?? []) visitDeep(block, visit2);
}
function censusOfDocument(doc) {
  const counts = /* @__PURE__ */ new Map();
  const keyByBlockId = /* @__PURE__ */ new Map();
  eachBlock(doc, (block) => {
    const key = safeCensusKey(block);
    counts.set(key, (counts.get(key) ?? 0) + 1);
    const id = block.id;
    if (typeof id === "string") keyByBlockId.set(id, key);
  });
  const items = [];
  const seen = /* @__PURE__ */ new Set();
  const push = (itemId, blockId) => {
    if (!itemId || seen.has(itemId)) return;
    seen.add(itemId);
    items.push({
      itemId,
      censusKey: keyByBlockId.get(blockId) ?? UNKNOWN_CENSUS_KEY
    });
  };
  for (const section of doc.sections ?? []) {
    const inv = inventorySection(section, {
      integrity: "coerce"
    });
    for (const group of inv.blankGroupsByBlock) {
      for (const key of group.keys) push(key.id, group.blockId);
    }
    for (const mc of inv.multipleChoice) push(mc.blockId, mc.blockId);
    for (const m of inv.matching) push(m.blockId, m.blockId);
    for (const c of inv.correspondence) push(c.blockId, c.blockId);
    for (const o of inv.ordering) push(o.blockId, o.blockId);
    for (const g of inv.graphs) push(g.blockId, g.blockId);
    for (const id of inv.freeText) push(id, id);
    for (const { blockId } of inv.photos) push(blockId, blockId);
  }
  return {
    counts: [...counts].map(([censusKey, blockCount]) => ({
      censusKey,
      blockCount
    })),
    items
  };
}

// packages/viewer/src/server/serveRev.ts
var API_VERSION = 1;
var SERVE_TRANSFORM_REV = 2;
var SERVE_REV = `${API_VERSION}.${ACTIVITY_SCHEMA_VERSION}.${SERVE_TRANSFORM_REV}.${SANITIZER_REV}`;

// packages/viewer/src/sanitize/serveSeed.ts
function serveSeed(versionId, studentId) {
  return `${versionId}:${studentId}`;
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

// packages/viewer/src/server/uuid.ts
var UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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
function seedText(values, name) {
  const v = values[name];
  if (v === void 0) return void 0;
  if (!Array.isArray(v)) {
    const spelled = SPELLINGS.get(values)?.[name];
    if (spelled !== void 0) return spelled;
  }
  return formatSeedValue(v);
}

// packages/viewer/src/sanitize/substitute.ts
var REF_RE = /\{([a-z][a-z0-9_]*)\}/g;
var SEED_MACRO_RE = /\\seed\{([a-z][a-z0-9_]*)\}/g;
function substituteText(text, values) {
  return text.replace(REF_RE, (whole, name) => seedText(values, name) ?? whole);
}
function substituteLatex(latex, values) {
  return latex.replace(SEED_MACRO_RE, (whole, name) => {
    return Array.isArray(values[name]) ? whole : seedText(values, name) ?? whole;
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
    table.columns.forEach((name, i) => {
      const v = row[i];
      if (typeof v === "number") out[name] = v;
    });
  });
  return out;
}
function dolAllowance(dol) {
  return dol.retake === true ? 2 : 1;
}
function servedDol(section, state) {
  return { ...section, dol: state };
}
function formToServe(allowance, attempts, retakeOpen) {
  if (attempts <= 0) return 1;
  if (attempts >= allowance) return Math.min(attempts, allowance);
  return retakeOpen ? attempts + 1 : attempts;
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

// packages/viewer/src/server/get-activity-handler.ts
var JOIN_CODE_RE = /^[A-Za-z0-9]{4,12}$/;
var META_WINDOW_MS = 6e4;
var META_MAX_PER_WINDOW = 600;
function createMetaRateLimiter(now = Date.now) {
  const metaHits = /* @__PURE__ */ new Map();
  return function metaRateLimited(ip) {
    const t = now();
    const hits = (metaHits.get(ip) ?? []).filter(
      (hit) => t - hit < META_WINDOW_MS
    );
    if (hits.length >= META_MAX_PER_WINDOW) {
      metaHits.set(ip, hits);
      return true;
    }
    hits.push(t);
    metaHits.set(ip, hits);
    if (metaHits.size > 1e4) metaHits.clear();
    return false;
  };
}
function createGetActivityHandler(deps) {
  const { db, cors } = deps;
  const metaRateLimited = createMetaRateLimiter(deps.now ?? Date.now);
  async function handleGetActivity(req) {
    const preflight = cors.handlePreflight(req);
    if (preflight) return preflight;
    if (req.method !== "GET") {
      return cors.errorResponse(req, 405, "Method not allowed");
    }
    const url2 = new URL(req.url);
    const activityId = url2.searchParams.get("activity_id") ?? "";
    const versionId = url2.searchParams.get("version_id");
    const metaOnly = url2.searchParams.get("meta") === "1";
    const joinCode = url2.searchParams.get("join_code");
    if (joinCode !== null) {
      if (!metaOnly) {
        return cors.errorResponse(req, 400, "join_code requires meta=1");
      }
      const code = joinCode.trim();
      if (!JOIN_CODE_RE.test(code)) {
        return cors.errorResponse(req, 400, "join_code must be a class code");
      }
      const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
      if (metaRateLimited(ip)) {
        return cors.errorResponse(req, 429, "Too many requests");
      }
      const { data, error: error2 } = await db.classMeta(code);
      if (error2) {
        console.error("[get-activity] class meta RPC error:", error2);
        return cors.errorResponse(req, 500, "Lookup failed");
      }
      if (!data) return cors.errorResponse(req, 404, "Not available");
      return cors.jsonResponse(
        req,
        // The wire-leak contract: the class NAME and nothing else, plus
        // `closed: true` for an archived class (0116, E-3 A-5), so the join
        // page says "closed" before sign-in, as join_class does after it.
        data.closed === true ? { api_version: API_VERSION, class_name: data.name, closed: true } : { api_version: API_VERSION, class_name: data.name },
        { headers: { "Cache-Control": "no-cache" } }
      );
    }
    if (!UUID_RE.test(activityId)) {
      return cors.errorResponse(req, 400, "activity_id must be a UUID");
    }
    if (metaOnly) {
      const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
      if (metaRateLimited(ip)) {
        return cors.errorResponse(req, 429, "Too many requests");
      }
      const { data, error: error2 } = await db.publicMeta(activityId);
      if (error2) {
        console.error("[get-activity] meta RPC error:", error2);
        return cors.errorResponse(req, 500, "Lookup failed");
      }
      if (!data) return cors.errorResponse(req, 404, "Not available");
      return cors.jsonResponse(
        req,
        {
          api_version: API_VERSION,
          title: data.title,
          teacher_name: data.teacher_name
        },
        { headers: { "Cache-Control": "no-cache" } }
      );
    }
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return cors.errorResponse(req, 401, "Missing Authorization header");
    }
    const {
      data: current,
      error: rpcError,
      status: rpcHttpStatus
    } = await db.publishedActivity(authHeader, activityId);
    if (rpcError) {
      const failure2 = rpcFailure("get-activity", rpcError, rpcHttpStatus);
      return cors.errorResponse(req, failure2.status, failure2.message);
    }
    if (!current) return cors.errorResponse(req, 404, "Not available");
    const row = current;
    const openMode = url2.searchParams.get("open") === "1";
    if (!versionId && !openMode) {
      return cors.jsonResponse(
        req,
        {
          api_version: API_VERSION,
          activity_id: activityId,
          version_id: row.version_id,
          version_num: row.version_num,
          title: row.title,
          // How this version's document is served right now (serveRev.ts): a
          // device copy is reused only when it was served under the same one.
          serve_rev: SERVE_REV
        },
        { headers: { "Cache-Control": "no-cache" } }
      );
    }
    if (openMode) {
      if (versionId !== null) {
        return cors.errorResponse(req, 400, "open=1 takes no version_id");
      }
      if (url2.searchParams.get("have_version") === row.version_id && url2.searchParams.get("have_rev") === SERVE_REV) {
        return cors.jsonResponse(
          req,
          {
            api_version: API_VERSION,
            kind: "unchanged",
            activity_id: activityId,
            version_id: row.version_id,
            version_num: row.version_num,
            title: row.title,
            serve_rev: SERVE_REV
          },
          { headers: { "Cache-Control": "no-store" } }
        );
      }
    }
    if (!openMode && !UUID_RE.test(versionId ?? "")) {
      return cors.errorResponse(req, 400, "version_id must be a UUID");
    }
    if (!openMode && versionId !== row.version_id) {
      return cors.errorResponse(req, 404, "Not the current version", {
        code: "stale_version",
        current_version_id: row.version_id
      });
    }
    const servedVersionId = row.version_id;
    let sanitized = null;
    const { data: cached2, error: cacheErr } = await db.readCache(
      servedVersionId,
      SANITIZER_REV
    );
    if (cacheErr) {
      console.error("[get-activity] cache read failed:", cacheErr);
    }
    if (cached2) {
      sanitized = cached2.content;
    }
    if (!sanitized) {
      const { data: version2, error: vErr } = await db.readVersion(servedVersionId);
      if (vErr || !version2) {
        console.error("[get-activity] version read failed:", vErr);
        return cors.errorResponse(req, 500, "Version read failed");
      }
      let upgraded;
      try {
        upgraded = upgradeActivityDocument(version2.content);
      } catch (err) {
        console.error("[get-activity] upgrade failed:", err);
        const detail = err instanceof UpgradeError ? err.message : "Upgrade failed";
        return cors.errorResponse(req, 500, "Activity content cannot be served", {
          code: "upgrade_failed",
          detail
        });
      }
      sanitized = sanitizeActivityDocument(upgraded.doc);
      let censusOk = true;
      try {
        const { error: censusErr } = await db.writeCensus(
          servedVersionId,
          censusOfDocument(upgraded.doc)
        );
        if (censusErr) {
          censusOk = false;
          console.error("[get-activity] census write failed:", censusErr);
        }
      } catch (err) {
        censusOk = false;
        console.error("[get-activity] census threw:", err);
      }
      if (censusOk) {
        const { error: upsertErr } = await db.upsertCache({
          version_id: servedVersionId,
          sanitizer_rev: SANITIZER_REV,
          schema_version: upgraded.doc.schemaVersion,
          content: sanitized
        });
        if (upsertErr) {
          console.error("[get-activity] cache upsert failed:", upsertErr);
        } else {
          const { error: gcErr } = await db.deleteStaleCache(
            servedVersionId,
            SANITIZER_REV
          );
          if (gcErr) {
            console.error("[get-activity] stale-cache GC failed:", gcErr);
          }
        }
      }
    }
    const userId = jwtSub(authHeader) ?? "anonymous";
    const baseSeed = serveSeed(servedVersionId, userId);
    const dol = findDolSection(sanitized);
    let dolServed = null;
    if (dol) {
      const primary = dolPrimary(sanitized, dol.id);
      const { data: state, error: stateErr } = await db.dolState(authHeader, {
        activityId,
        versionId: servedVersionId,
        sectionId: dol.id,
        rubricPrimary: primary?.rubric === true
      });
      if (stateErr || !state) {
        console.error("[get-activity] my_dol_state failed:", stateErr);
        return cors.errorResponse(req, 500, "Could not load your check", { code: "dol_state_failed" });
      }
      const allowance = dolAllowance(dol.dol);
      dolServed = {
        allowance,
        attempts: state.attempts,
        form: formToServe(allowance, state.attempts, state.retake_open),
        retakeOpen: state.retake_open,
        passed: state.passed,
        markFirst: primary?.rubric === true,
        practiceAvailable: state.practice_available === true
      };
    }
    let served = applyServeShuffles(
      sanitized,
      baseSeed,
      dol && dolServed ? { [dol.id]: dolSeedKey(baseSeed, dolServed.form) } : void 0
    );
    const seedVars = served.meta?.seedVars ?? [];
    const isSeeded = seedVars.length > 0 || dol !== null;
    if (isSeeded) {
      const values = seedVars.length > 0 ? deriveSeedValues(seedVars, baseSeed) : {};
      served = substituteBySection(
        served,
        values,
        dol && dolServed ? { id: dol.id, values: deriveDolValues(dol.dol, baseSeed, dolServed.form) } : void 0
      );
      const restMeta = { ...served.meta };
      delete restMeta.seedVars;
      served = { ...served, meta: restMeta };
      if (dol && dolServed) {
        const state = dolServed;
        served = {
          ...served,
          sections: served.sections.map(
            (sec) => sec.id === dol.id ? servedDol(sec, state) : sec
          )
        };
      }
    }
    return new Response(
      JSON.stringify({
        api_version: API_VERSION,
        ...openMode ? { kind: "document" } : {},
        activity_id: activityId,
        version: {
          id: servedVersionId,
          num: row.version_num,
          schema_version: served.schemaVersion
        },
        title: row.title,
        serve_rev: SERVE_REV,
        activity: served
      }),
      {
        status: 200,
        headers: {
          ...cors.corsHeaders(req),
          "Content-Type": "application/json",
          // Version-keyed URL → immutable. private: student content never lands
          // in shared caches. A republish changes the URL via resolve, so this
          // never needs to expire.
          //
          // EXCEPT seeded activities (R1): the URL is user-independent, so on
          // a SHARED browser profile an immutable cached response would hand
          // student B student A's numbers — and the server would grade B
          // against B's. no-store, unconditionally, for exactly those.
          //
          // And every OPEN response (O3): its URL is not version-keyed.
          "Cache-Control": isSeeded || openMode ? "no-store" : "private, max-age=31536000, immutable"
        }
      }
    );
  }
  return async function handleGetActivityGuarded(req) {
    try {
      return await handleGetActivity(req);
    } catch (err) {
      console.error("[get-activity] unhandled error", err);
      return cors.errorResponse(req, 500, "Could not load this activity", { code: "internal" });
    }
  };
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
  ACTIVITY_SCHEMA_VERSION,
  SANITIZER_REV,
  UNKNOWN_CENSUS_KEY,
  UpgradeError,
  applyServeShuffles,
  censusOfDocument,
  createGetActivityHandler,
  createRestClient,
  sanitizeActivityDocument,
  sanitizeBlock,
  seededShuffle,
  upgradeActivityDocument
};
