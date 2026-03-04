/**
 * Create activities table.
 * @param {import('knex')} knex
 */
exports.up = async function up(knex) {
  const exists = await knex.schema.hasTable('activities');
  if (exists) return;

  await knex.schema.createTable('activities', (table) => {
    table.string('id').primary();
    table
      .string('user_id')
      .notNullable()
      .references('id')
      .inTable('users')
      .onDelete('CASCADE');
    table.string('type').notNullable();
    table.float('value').notNullable();
    table.string('unit').notNullable();
    table.text('metadata'); // encrypted JSON
    table.timestamp('recorded_at').notNullable();
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());

    table.index(['user_id', 'recorded_at'], 'idx_activities_user_recorded');
    table.index(['user_id', 'type'], 'idx_activities_user_type');
  });
};

exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('activities');
};

