"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPrismaClientClass = getPrismaClientClass;
const runtime = __importStar(require("@prisma/client/runtime/client"));
const config = {
    "previewFeatures": [],
    "clientVersion": "7.9.1",
    "engineVersion": "e922089b7d7502aff4249d5da3420f6fa55fc6ad",
    "activeProvider": "sqlite",
    "inlineSchema": "generator client {\n  provider = \"prisma-client\"\n  output   = \"../generated/prisma\"\n}\n\ndatasource db {\n  provider = \"sqlite\"\n}\n\nmodel Restaurant {\n  id        String   @id @default(cuid())\n  name      String\n  slug      String   @unique\n  email     String?\n  phone     String?\n  address   String?\n  city      String?\n  state     String?\n  zipCode   String?  @map(\"zip_code\")\n  country   String   @default(\"US\")\n  timezone  String   @default(\"America/New_York\")\n  currency  String   @default(\"USD\")\n  taxRate   Float    @default(0) @map(\"tax_rate\")\n  isActive  Boolean  @default(true) @map(\"is_active\")\n  createdAt DateTime @default(now()) @map(\"created_at\")\n  updatedAt DateTime @updatedAt @map(\"updated_at\")\n\n  @@map(\"restaurants\")\n}\n",
    "runtimeDataModel": {
        "models": {},
        "enums": {},
        "types": {}
    },
    "parameterizationSchema": {
        "strings": [],
        "graph": ""
    }
};
config.runtimeDataModel = JSON.parse("{\"models\":{\"Restaurant\":{\"fields\":[{\"name\":\"id\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"name\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"slug\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"email\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"phone\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"address\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"city\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"state\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"zipCode\",\"kind\":\"scalar\",\"type\":\"String\",\"dbName\":\"zip_code\"},{\"name\":\"country\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"timezone\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"currency\",\"kind\":\"scalar\",\"type\":\"String\"},{\"name\":\"taxRate\",\"kind\":\"scalar\",\"type\":\"Float\",\"dbName\":\"tax_rate\"},{\"name\":\"isActive\",\"kind\":\"scalar\",\"type\":\"Boolean\",\"dbName\":\"is_active\"},{\"name\":\"createdAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"created_at\"},{\"name\":\"updatedAt\",\"kind\":\"scalar\",\"type\":\"DateTime\",\"dbName\":\"updated_at\"}],\"dbName\":\"restaurants\"}},\"enums\":{},\"types\":{}}");
config.parameterizationSchema = {
    strings: JSON.parse("[\"where\",\"Restaurant.findUnique\",\"Restaurant.findUniqueOrThrow\",\"orderBy\",\"cursor\",\"Restaurant.findFirst\",\"Restaurant.findFirstOrThrow\",\"Restaurant.findMany\",\"data\",\"Restaurant.createOne\",\"Restaurant.createMany\",\"Restaurant.createManyAndReturn\",\"Restaurant.updateOne\",\"Restaurant.updateMany\",\"Restaurant.updateManyAndReturn\",\"create\",\"update\",\"Restaurant.upsertOne\",\"Restaurant.deleteOne\",\"Restaurant.deleteMany\",\"having\",\"_count\",\"_avg\",\"_sum\",\"_min\",\"_max\",\"Restaurant.groupBy\",\"Restaurant.aggregate\",\"AND\",\"OR\",\"NOT\",\"id\",\"name\",\"slug\",\"email\",\"phone\",\"address\",\"city\",\"state\",\"zipCode\",\"country\",\"timezone\",\"currency\",\"taxRate\",\"isActive\",\"createdAt\",\"updatedAt\",\"equals\",\"in\",\"notIn\",\"lt\",\"lte\",\"gt\",\"gte\",\"not\",\"contains\",\"startsWith\",\"endsWith\",\"set\",\"increment\",\"decrement\",\"multiply\",\"divide\"]"),
    graph: "PAsQExwAACwAMB0AAAQAEB4AACwAMB8BAAAAASABAC0AISEBAAAAASIBAC4AISMBAC4AISQBAC4AISUBAC4AISYBAC4AIScBAC4AISgBAC0AISkBAC0AISoBAC0AISsIAC8AISwgADAAIS1AADEAIS5AADEAIQEAAAABACABAAAAAQAgExwAACwAMB0AAAQAEB4AACwAMB8BAC0AISABAC0AISEBAC0AISIBAC4AISMBAC4AISQBAC4AISUBAC4AISYBAC4AIScBAC4AISgBAC0AISkBAC0AISoBAC0AISsIAC8AISwgADAAIS1AADEAIS5AADEAIQYiAAAyACAjAAAyACAkAAAyACAlAAAyACAmAAAyACAnAAAyACADAAAABAAgAwAABQAwBAAAAQAgAwAAAAQAIAMAAAUAMAQAAAEAIAMAAAAEACADAAAFADAEAAABACAQHwEAAAABIAEAAAABIQEAAAABIgEAAAABIwEAAAABJAEAAAABJQEAAAABJgEAAAABJwEAAAABKAEAAAABKQEAAAABKgEAAAABKwgAAAABLCAAAAABLUAAAAABLkAAAAABAQgAAAkAIBAfAQAAAAEgAQAAAAEhAQAAAAEiAQAAAAEjAQAAAAEkAQAAAAElAQAAAAEmAQAAAAEnAQAAAAEoAQAAAAEpAQAAAAEqAQAAAAErCAAAAAEsIAAAAAEtQAAAAAEuQAAAAAEBCAAACwAwAQgAAAsAMBAfAQA4ACEgAQA4ACEhAQA4ACEiAQA5ACEjAQA5ACEkAQA5ACElAQA5ACEmAQA5ACEnAQA5ACEoAQA4ACEpAQA4ACEqAQA4ACErCAA6ACEsIAA7ACEtQAA8ACEuQAA8ACECAAAAAQAgCAAADgAgEB8BADgAISABADgAISEBADgAISIBADkAISMBADkAISQBADkAISUBADkAISYBADkAIScBADkAISgBADgAISkBADgAISoBADgAISsIADoAISwgADsAIS1AADwAIS5AADwAIQIAAAAEACAIAAAQACACAAAABAAgCAAAEAAgAwAAAAEAIA8AAAkAIBAAAA4AIAEAAAABACABAAAABAAgCxUAADMAIBYAADQAIBcAADcAIBgAADYAIBkAADUAICIAADIAICMAADIAICQAADIAICUAADIAICYAADIAICcAADIAIBMcAAAaADAdAAAXABAeAAAaADAfAQAbACEgAQAbACEhAQAbACEiAQAcACEjAQAcACEkAQAcACElAQAcACEmAQAcACEnAQAcACEoAQAbACEpAQAbACEqAQAbACErCAAdACEsIAAeACEtQAAfACEuQAAfACEDAAAABAAgAwAAFgAwFAAAFwAgAwAAAAQAIAMAAAUAMAQAAAEAIBMcAAAaADAdAAAXABAeAAAaADAfAQAbACEgAQAbACEhAQAbACEiAQAcACEjAQAcACEkAQAcACElAQAcACEmAQAcACEnAQAcACEoAQAbACEpAQAbACEqAQAbACErCAAdACEsIAAeACEtQAAfACEuQAAfACEOFQAAIQAgGAAAKwAgGQAAKwAgLwEAAAABMAEAAAAEMQEAAAAEMgEAAAABMwEAAAABNAEAAAABNQEAAAABNgEAKgAhNwEAAAABOAEAAAABOQEAAAABDhUAACgAIBgAACkAIBkAACkAIC8BAAAAATABAAAABTEBAAAABTIBAAAAATMBAAAAATQBAAAAATUBAAAAATYBACcAITcBAAAAATgBAAAAATkBAAAAAQ0VAAAhACAWAAAmACAXAAAmACAYAAAmACAZAAAmACAvCAAAAAEwCAAAAAQxCAAAAAQyCAAAAAEzCAAAAAE0CAAAAAE1CAAAAAE2CAAlACEFFQAAIQAgGAAAJAAgGQAAJAAgLyAAAAABNiAAIwAhCxUAACEAIBgAACIAIBkAACIAIC9AAAAAATBAAAAABDFAAAAABDJAAAAAATNAAAAAATRAAAAAATVAAAAAATZAACAAIQsVAAAhACAYAAAiACAZAAAiACAvQAAAAAEwQAAAAAQxQAAAAAQyQAAAAAEzQAAAAAE0QAAAAAE1QAAAAAE2QAAgACEILwIAAAABMAIAAAAEMQIAAAAEMgIAAAABMwIAAAABNAIAAAABNQIAAAABNgIAIQAhCC9AAAAAATBAAAAABDFAAAAABDJAAAAAATNAAAAAATRAAAAAATVAAAAAATZAACIAIQUVAAAhACAYAAAkACAZAAAkACAvIAAAAAE2IAAjACECLyAAAAABNiAAJAAhDRUAACEAIBYAACYAIBcAACYAIBgAACYAIBkAACYAIC8IAAAAATAIAAAABDEIAAAABDIIAAAAATMIAAAAATQIAAAAATUIAAAAATYIACUAIQgvCAAAAAEwCAAAAAQxCAAAAAQyCAAAAAEzCAAAAAE0CAAAAAE1CAAAAAE2CAAmACEOFQAAKAAgGAAAKQAgGQAAKQAgLwEAAAABMAEAAAAFMQEAAAAFMgEAAAABMwEAAAABNAEAAAABNQEAAAABNgEAJwAhNwEAAAABOAEAAAABOQEAAAABCC8CAAAAATACAAAABTECAAAABTICAAAAATMCAAAAATQCAAAAATUCAAAAATYCACgAIQsvAQAAAAEwAQAAAAUxAQAAAAUyAQAAAAEzAQAAAAE0AQAAAAE1AQAAAAE2AQApACE3AQAAAAE4AQAAAAE5AQAAAAEOFQAAIQAgGAAAKwAgGQAAKwAgLwEAAAABMAEAAAAEMQEAAAAEMgEAAAABMwEAAAABNAEAAAABNQEAAAABNgEAKgAhNwEAAAABOAEAAAABOQEAAAABCy8BAAAAATABAAAABDEBAAAABDIBAAAAATMBAAAAATQBAAAAATUBAAAAATYBACsAITcBAAAAATgBAAAAATkBAAAAARMcAAAsADAdAAAEABAeAAAsADAfAQAtACEgAQAtACEhAQAtACEiAQAuACEjAQAuACEkAQAuACElAQAuACEmAQAuACEnAQAuACEoAQAtACEpAQAtACEqAQAtACErCAAvACEsIAAwACEtQAAxACEuQAAxACELLwEAAAABMAEAAAAEMQEAAAAEMgEAAAABMwEAAAABNAEAAAABNQEAAAABNgEAKwAhNwEAAAABOAEAAAABOQEAAAABCy8BAAAAATABAAAABTEBAAAABTIBAAAAATMBAAAAATQBAAAAATUBAAAAATYBACkAITcBAAAAATgBAAAAATkBAAAAAQgvCAAAAAEwCAAAAAQxCAAAAAQyCAAAAAEzCAAAAAE0CAAAAAE1CAAAAAE2CAAmACECLyAAAAABNiAAJAAhCC9AAAAAATBAAAAABDFAAAAABDJAAAAAATNAAAAAATRAAAAAATVAAAAAATZAACIAIQAAAAAAAAE6AQAAAAEBOgEAAAABBToIAAAAATsIAAAAATwIAAAAAT0IAAAAAT4IAAAAAQE6IAAAAAEBOkAAAAABAAAAAAUVAAYWAAcXAAgYAAkZAAoAAAAAAAUVAAYWAAcXAAgYAAkZAAoBAgECAwEFBgEGBwEHCAEJCgEKDAILDQMMDwENEQIOEgQREwESFAETFQIaGAUbGQs"
};
async function decodeBase64AsWasm(wasmBase64) {
    const { Buffer } = await import('node:buffer');
    const wasmArray = Buffer.from(wasmBase64, 'base64');
    return new WebAssembly.Module(wasmArray);
}
config.compilerWasm = {
    getRuntime: async () => await import("@prisma/client/runtime/query_compiler_fast_bg.sqlite.mjs"),
    getQueryCompilerWasmModule: async () => {
        const { wasm } = await import("@prisma/client/runtime/query_compiler_fast_bg.sqlite.wasm-base64.mjs");
        return await decodeBase64AsWasm(wasm);
    },
    importName: "./query_compiler_fast_bg.js"
};
function getPrismaClientClass() {
    return runtime.getPrismaClient(config);
}
//# sourceMappingURL=class.js.map