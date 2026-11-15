import { MigrationInterface, QueryRunner, Table } from "typeorm";

export class ClientV4_1794758294000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`UPDATE "client" SET user_account = NULL`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {}
}
