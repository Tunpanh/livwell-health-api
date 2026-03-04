/**
 * Create users table.
 * @param {import('knex')} knex
 */
exports.up = async function up(knex) {
  const exists = await knex.schema.hasTable('users');
  if (exists) return;

  await knex.schema.createTable('users', (table) => {
    table.string('id').primary();
    table.string('email').notNullable().unique().index();
    table.string('password_hash').notNullable();
    table.string('role').notNullable().defaultTo('user');
    table.string('full_name').notNullable();
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at').notNullable().defaultTo(knex.fn.now());
  });
};

exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('users');
};

