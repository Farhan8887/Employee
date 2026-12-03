import { createRequire } from "node:module";
import path from "node:path";

const requireFromProject = createRequire(
  /* turbopackIgnore: true */ path.join(process.cwd(), "package.json")
);

const { MongoClient, ObjectId } = requireFromProject("mongodb");

export { MongoClient, ObjectId };
