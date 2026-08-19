require("dotenv").config();

const express = require("express");
const { Pool } = require("pg");
const swaggerUi = require("swagger-ui-express");

const app = express();
const PORT = process.env.PORT || 3000;

// =========================
// Middleware
// =========================

app.use(express.json());

// =========================
// PostgreSQL Connection
// =========================

const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "task_manager",
  password: process.env.DB_PASSWORD,
  port: 5432,
});

// Test database connection
pool.query("SELECT NOW()", (error, result) => {
  if (error) {
    console.error("Database connection failed:", error.message);
  } else {
    console.log("Database connected:", result.rows[0]);
  }
});

// =========================
// Swagger / OpenAPI
// =========================

const swaggerSpec = {
  openapi: "3.0.0",

  info: {
    title: "Task Manager API",
    version: "1.0.0",
    description: "REST API for managing tasks",
  },

  servers: [
    {
      url: `http://localhost:${PORT}`,
    },
  ],

  tags: [
    {
      name: "Tasks",
      description: "Task management operations",
    },
  ],

  paths: {
    // =========================
    // GET /api/tasks
    // =========================

    "/api/tasks": {
      get: {
        tags: ["Tasks"],
        summary: "Get all tasks",

        responses: {
          "200": {
            description: "List of all tasks",

            content: {
              "application/json": {
                schema: {
                  type: "array",

                  items: {
                    type: "object",

                    properties: {
                      id: {
                        type: "integer",
                        example: 1,
                      },

                      title: {
                        type: "string",
                        example: "Learn Node.js",
                      },

                      completed: {
                        type: "boolean",
                        example: false,
                      },

                      created_at: {
                        type: "string",
                        format: "date-time",
                      },
                    },
                  },
                },
              },
            },
          },

          "500": {
            description: "Database error",
          },
        },
      },

      // =========================
      // POST /api/tasks
      // =========================

      post: {
        tags: ["Tasks"],
        summary: "Create a new task",

        requestBody: {
          required: true,

          content: {
            "application/json": {
              schema: {
                type: "object",

                required: ["title"],

                properties: {
                  title: {
                    type: "string",
                    example: "Learn Express",
                  },

                  completed: {
                    type: "boolean",
                    example: false,
                  },
                },
              },
            },
          },
        },

        responses: {
          "201": {
            description: "Task created successfully",

            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/Task",
                },
              },
            },
          },

          "400": {
            description: "Title is required",
          },

          "500": {
            description: "Database error",
          },
        },
      },
    },

    // =========================
    // PUT /api/tasks/{id}
    // DELETE /api/tasks/{id}
    // =========================

    "/api/tasks/{id}": {
      put: {
        tags: ["Tasks"],
        summary: "Update a task",

        parameters: [
          {
            name: "id",
            in: "path",
            required: true,

            description: "Task ID",

            schema: {
              type: "integer",
            },

            example: 1,
          },
        ],

        requestBody: {
          required: true,

          content: {
            "application/json": {
              schema: {
                type: "object",

                properties: {
                  title: {
                    type: "string",
                    example: "Learn Advanced Node.js",
                  },

                  completed: {
                    type: "boolean",
                    example: true,
                  },
                },
              },
            },
          },
        },

        responses: {
          "200": {
            description: "Task updated successfully",

            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/Task",
                },
              },
            },
          },

          "404": {
            description: "Task not found",
          },

          "500": {
            description: "Database error",
          },
        },
      },

      delete: {
        tags: ["Tasks"],
        summary: "Delete a task",

        parameters: [
          {
            name: "id",
            in: "path",
            required: true,

            description: "Task ID",

            schema: {
              type: "integer",
            },

            example: 1,
          },
        ],

        responses: {
          "200": {
            description: "Task deleted successfully",
          },

          "404": {
            description: "Task not found",
          },

          "500": {
            description: "Database error",
          },
        },
      },
    },

    // =========================
    // GET /
    // =========================

    "/": {
      get: {
        summary: "Check whether the API is running",

        responses: {
          "200": {
            description: "API is running",
          },
        },
      },
    },
  },

  // =========================
  // Swagger Schemas
  // =========================

  components: {
    schemas: {
      Task: {
        type: "object",

        properties: {
          id: {
            type: "integer",
            example: 1,
          },

          title: {
            type: "string",
            example: "Learn Node.js",
          },

          completed: {
            type: "boolean",
            example: false,
          },

          created_at: {
            type: "string",
            format: "date-time",
          },
        },
      },
    },
  },
};

// Swagger UI
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec)
);

// =========================
// HOME API
// =========================

app.get("/", (req, res) => {
  res.send("Task Manager API is running!");
});

// =========================
// GET ALL TASKS
// =========================

app.get("/api/tasks", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM tasks ORDER BY id"
    );

    res.status(200).json(result.rows);
  } catch (error) {
    console.error("GET tasks error:", error);

    res.status(500).json({
      error: "Database query failed",
    });
  }
});

// =========================
// CREATE TASK
// =========================

app.post("/api/tasks", async (req, res) => {
  try {
    const { title, completed = false } = req.body;

    // Validate title
    if (!title || title.trim() === "") {
      return res.status(400).json({
        error: "Title is required",
      });
    }

    const result = await pool.query(
      `INSERT INTO tasks (title, completed)
       VALUES ($1, $2)
       RETURNING *`,
      [title, completed]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("POST task error:", error);

    res.status(500).json({
      error: "Database query failed",
    });
  }
});

// =========================
// UPDATE TASK
// =========================

app.put("/api/tasks/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { title, completed } = req.body;

    const result = await pool.query(
      `UPDATE tasks
       SET title = COALESCE($1, title),
           completed = COALESCE($2, completed)
       WHERE id = $3
       RETURNING *`,
      [title, completed, id]
    );

    // Task doesn't exist
    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Task not found",
      });
    }

    res.status(200).json(result.rows[0]);
  } catch (error) {
    console.error("PUT task error:", error);

    res.status(500).json({
      error: "Database query failed",
    });
  }
});

// =========================
// DELETE TASK
// =========================

app.delete("/api/tasks/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `DELETE FROM tasks
       WHERE id = $1
       RETURNING *`,
      [id]
    );

    // Task doesn't exist
    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Task not found",
      });
    }

    res.status(200).json({
      message: "Task deleted successfully",
      task: result.rows[0],
    });
  } catch (error) {
    console.error("DELETE task error:", error);

    res.status(500).json({
      error: "Database query failed",
    });
  }
});

// =========================
// START SERVER
// =========================

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log(`Swagger UI: http://localhost:${PORT}/api-docs/`);
});