const successResponse = {
  description: "Successful response.",
  content: {
    "application/json": {
      schema: {
        type: "object",
        required: ["success", "data", "meta"],
        properties: {
          success: { type: "boolean", const: true },
          data: {},
          meta: {
            type: "object",
            properties: {
              locale: { type: "string", enum: ["bn", "en", "hi"] },
              generatedAt: { type: "string", format: "date-time" },
            },
          },
        },
      },
    },
  },
};

const errorResponse = {
  description: "Request failed.",
  content: {
    "application/json": {
      schema: {
        type: "object",
        required: ["success", "error"],
        properties: {
          success: { type: "boolean", const: false },
          error: {
            type: "object",
            required: ["code", "message"],
            properties: {
              code: { type: "string" },
              message: { type: "string" },
            },
          },
        },
      },
    },
  },
};

const jsonRequest = {
  required: true,
  content: {
    "application/json": {
      schema: { type: "object", additionalProperties: true },
    },
  },
};

const apiOperation = (summary: string) => ({
  summary,
  parameters: [
    {
      name: "lang",
      in: "query",
      required: false,
      schema: { type: "string", enum: ["bn", "en", "hi"], default: "bn" },
    },
  ],
  responses: {
    "200": successResponse,
    "400": errorResponse,
    "401": errorResponse,
  },
});

export const openApiDocument = {
  openapi: "3.1.0",
  info: {
    title: "Rashikotha API",
    version: "1.0.0",
    description:
      "Bangla-first astrology and horoscope API. All JSON responses use a success/data/meta or success/error envelope. Set lang=bn, en, or hi; the default is bn.",
  },
  servers: [{ url: "/api/v1" }],
  tags: [
    { name: "Public" },
    { name: "Account" },
    { name: "Astrology" },
    { name: "Jyotishi" },
  ],
  components: {
    securitySchemes: {
      ApiKey: {
        type: "apiKey",
        in: "header",
        name: "X-API-Key",
      },
      SessionCookie: {
        type: "apiKey",
        in: "cookie",
        name: "rashikotha_session",
      },
    },
    responses: { Error: errorResponse },
  },
  paths: {
    "/health": {
      get: { ...apiOperation("Check API availability"), tags: ["Public"] },
    },
    "/signs": {
      get: { ...apiOperation("List zodiac signs"), tags: ["Public"] },
    },
    "/signs/{slug}": {
      get: {
        ...apiOperation("Get a zodiac sign"),
        tags: ["Public"],
        parameters: [
          ...apiOperation("").parameters,
          {
            name: "slug",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
      },
    },
    "/horoscope/today": {
      get: { ...apiOperation("Get today's horoscopes"), tags: ["Public"] },
    },
    "/horoscope/{period}": {
      get: {
        ...apiOperation(
          "Get all sign summaries and rating averages for a period",
        ),
        tags: ["Public"],
        parameters: [
          ...apiOperation("").parameters,
          {
            name: "period",
            in: "path",
            required: true,
            schema: {
              type: "string",
              enum: ["daily", "weekly", "monthly", "yearly"],
            },
          },
        ],
      },
    },
    "/horoscope/{period}/{sign}": {
      get: {
        ...apiOperation("Get a horoscope by period and sign"),
        tags: ["Public"],
        parameters: [
          ...apiOperation("").parameters,
          {
            name: "period",
            in: "path",
            required: true,
            schema: {
              type: "string",
              enum: ["daily", "weekly", "monthly", "yearly"],
            },
          },
          {
            name: "sign",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
          {
            name: "date",
            in: "query",
            required: false,
            schema: { type: "string", format: "date" },
          },
        ],
      },
    },
    "/horoscope/personal": {
      post: {
        ...apiOperation("Get a saved chart's daily horoscope"),
        tags: ["Account"],
        security: [{ SessionCookie: [] }],
        requestBody: jsonRequest,
      },
    },
    "/panjika": {
      get: { ...apiOperation("Get the Bangla panjika"), tags: ["Public"] },
    },
    "/sky/moon": {
      get: { ...apiOperation("Get moon position and phase"), tags: ["Public"] },
    },
    "/sky/planets": {
      get: { ...apiOperation("Get planetary positions"), tags: ["Public"] },
    },
    "/lucky": {
      get: { ...apiOperation("Get lucky details"), tags: ["Public"] },
    },
    "/compatibility": {
      post: {
        ...apiOperation("Compare two zodiac signs"),
        tags: ["Public"],
        requestBody: jsonRequest,
      },
    },
    "/dreams": {
      get: { ...apiOperation("Search dream meanings"), tags: ["Public"] },
    },
    "/dreams/{slug}": {
      get: {
        ...apiOperation("Get a dream meaning"),
        tags: ["Public"],
        parameters: [
          ...apiOperation("").parameters,
          {
            name: "slug",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
      },
    },
    "/glossary": {
      get: { ...apiOperation("List astrology terms"), tags: ["Public"] },
    },
    "/faq": {
      get: {
        ...apiOperation("List frequently asked questions"),
        tags: ["Public"],
      },
    },
    "/kundli": {
      post: {
        ...apiOperation("Calculate a birth chart"),
        tags: ["Astrology"],
        requestBody: jsonRequest,
      },
    },
    "/jyotishi/chat": {
      post: {
        summary: "Stream a Jyotishi chat response",
        tags: ["Jyotishi"],
        security: [{ SessionCookie: [] }],
        requestBody: jsonRequest,
        responses: {
          "200": {
            description:
              "Plain-text streamed response, starting with a disclaimer.",
            content: { "text/plain": { schema: { type: "string" } } },
          },
          "400": errorResponse,
          "401": errorResponse,
          "429": errorResponse,
        },
      },
    },
    "/account/register": {
      post: {
        ...apiOperation("Create an account"),
        tags: ["Account"],
        requestBody: jsonRequest,
        responses: {
          "201": successResponse,
          "400": errorResponse,
          "409": errorResponse,
        },
      },
    },
    "/account/login": {
      post: {
        ...apiOperation("Log in"),
        tags: ["Account"],
        requestBody: jsonRequest,
      },
    },
    "/account/logout": {
      post: {
        ...apiOperation("Log out"),
        tags: ["Account"],
        security: [{ SessionCookie: [] }],
      },
    },
    "/account/verify-email": {
      post: {
        ...apiOperation("Verify an email address or confirm an email change"),
        tags: ["Account"],
        requestBody: jsonRequest,
        responses: {
          "200": successResponse,
          "400": errorResponse,
          "409": errorResponse,
          "429": errorResponse,
        },
      },
    },
    "/account/resend-verification": {
      post: {
        ...apiOperation("Resend the signed-in user's verification email"),
        tags: ["Account"],
        security: [{ SessionCookie: [] }],
        responses: {
          "200": successResponse,
          "401": errorResponse,
          "429": errorResponse,
        },
      },
    },
    "/account/forgot-password": {
      post: {
        ...apiOperation("Request a password reset email"),
        tags: ["Account"],
        requestBody: jsonRequest,
        responses: {
          "200": successResponse,
          "400": errorResponse,
          "429": errorResponse,
        },
      },
    },
    "/account/reset-password": {
      post: {
        ...apiOperation("Reset a password using an emailed token"),
        tags: ["Account"],
        requestBody: jsonRequest,
        responses: {
          "200": successResponse,
          "400": errorResponse,
          "429": errorResponse,
        },
      },
    },
    "/account/change-password": {
      post: {
        ...apiOperation("Change the signed-in user's password"),
        tags: ["Account"],
        security: [{ SessionCookie: [] }],
        requestBody: jsonRequest,
        responses: {
          "200": successResponse,
          "400": errorResponse,
          "401": errorResponse,
          "429": errorResponse,
        },
      },
    },
    "/account/change-email": {
      post: {
        ...apiOperation("Request an email address change"),
        tags: ["Account"],
        security: [{ SessionCookie: [] }],
        requestBody: jsonRequest,
        responses: {
          "200": successResponse,
          "400": errorResponse,
          "401": errorResponse,
          "409": errorResponse,
          "429": errorResponse,
        },
      },
    },
    "/account/me": {
      get: {
        ...apiOperation("Get the current profile"),
        tags: ["Account"],
        security: [{ SessionCookie: [] }],
      },
      patch: {
        ...apiOperation("Update the current profile"),
        tags: ["Account"],
        security: [{ SessionCookie: [] }],
        requestBody: jsonRequest,
      },
      delete: {
        ...apiOperation("Delete the current account and its data"),
        tags: ["Account"],
        security: [{ SessionCookie: [] }],
      },
    },
    "/account/api-keys": {
      get: {
        ...apiOperation("List active API keys for the current account"),
        tags: ["Account"],
        security: [{ SessionCookie: [] }],
      },
      post: {
        ...apiOperation("Create an API key"),
        tags: ["Account"],
        security: [{ SessionCookie: [] }],
      },
    },
    "/account/api-keys/{id}": {
      delete: {
        ...apiOperation("Revoke an API key owned by the current account"),
        tags: ["Account"],
        security: [{ SessionCookie: [] }],
      },
    },
    "/account/subscriptions": {
      get: {
        ...apiOperation("List active email notification subscriptions"),
        tags: ["Account"],
        security: [{ SessionCookie: [] }],
      },
      post: {
        ...apiOperation("Create or update a notification subscription"),
        tags: ["Account"],
        security: [{ SessionCookie: [] }],
        requestBody: jsonRequest,
        responses: {
          "200": successResponse,
          "201": successResponse,
          "400": errorResponse,
          "401": errorResponse,
        },
      },
    },
    "/account/subscriptions/{id}": {
      delete: {
        ...apiOperation("Unsubscribe from email notifications"),
        tags: ["Account"],
        security: [{ SessionCookie: [] }],
        parameters: [
          ...apiOperation("").parameters,
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
      },
    },
  },
};
