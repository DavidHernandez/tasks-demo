import { sql, type Kysely } from 'kysely';

// Projects and their tasks, numbered per project.

export async function up(db: Kysely<any>): Promise<void> {
  await sql`
    CREATE FUNCTION set_updated_at() RETURNS trigger AS $$
    BEGIN
      NEW.updated_at = now();
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql
  `.execute(db);

  await db.schema
    .createTable('projects')
    .addColumn('id', 'uuid', (col) => col.primaryKey().defaultTo(sql`gen_random_uuid()`))
    .addColumn('key', 'text', (col) => col.notNull())
    .addColumn('name', 'text', (col) => col.notNull())
    .addColumn('description', 'text', (col) => col.notNull().defaultTo(''))
    .addColumn('next_task_number', 'integer', (col) => col.notNull().defaultTo(1))
    .addColumn('created_at', 'timestamptz', (col) => col.notNull().defaultTo(sql`now()`))
    .addColumn('updated_at', 'timestamptz', (col) => col.notNull().defaultTo(sql`now()`))
    .addUniqueConstraint('projects_key_unique', ['key'])
    .addCheckConstraint('projects_key_format', sql`key ~ '^[A-Z][A-Z0-9]{1,4}$'`)
    .addCheckConstraint('projects_next_task_number_positive', sql`next_task_number >= 1`)
    .execute();
  await sql`
    CREATE TRIGGER projects_set_updated_at BEFORE UPDATE ON projects
    FOR EACH ROW EXECUTE FUNCTION set_updated_at()
  `.execute(db);

  await db.schema
    .createTable('tasks')
    .addColumn('id', 'uuid', (col) => col.primaryKey().defaultTo(sql`gen_random_uuid()`))
    .addColumn('project_id', 'uuid', (col) =>
      col.notNull().references('projects.id').onDelete('cascade'),
    )
    .addColumn('number', 'integer', (col) => col.notNull())
    .addColumn('title', 'text', (col) => col.notNull())
    .addColumn('description', 'text', (col) => col.notNull().defaultTo(''))
    .addColumn('status', 'text', (col) => col.notNull().defaultTo('open'))
    .addColumn('priority', 'text', (col) => col.notNull().defaultTo('medium'))
    .addColumn('due_date', 'date')
    .addColumn('created_at', 'timestamptz', (col) => col.notNull().defaultTo(sql`now()`))
    .addColumn('updated_at', 'timestamptz', (col) => col.notNull().defaultTo(sql`now()`))
    .addUniqueConstraint('tasks_project_id_number_unique', ['project_id', 'number'])
    .addCheckConstraint('tasks_number_positive', sql`number >= 1`)
    .addCheckConstraint(
      'tasks_status_check',
      sql`status IN ('open', 'in-progress', 'blocked', 'done', 'cancelled')`,
    )
    .addCheckConstraint(
      'tasks_priority_check',
      sql`priority IN ('low', 'medium', 'high', 'urgent')`,
    )
    .execute();
  await sql`
    CREATE TRIGGER tasks_set_updated_at BEFORE UPDATE ON tasks
    FOR EACH ROW EXECUTE FUNCTION set_updated_at()
  `.execute(db);
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.dropTable('tasks').execute();
  await db.schema.dropTable('projects').execute();
  await sql`DROP FUNCTION set_updated_at()`.execute(db);
}
