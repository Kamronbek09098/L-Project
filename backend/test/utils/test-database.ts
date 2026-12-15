import "../../src/env.js";
import { DataSource, DataSourceOptions } from "typeorm";
import Entities from "../../src/users/core/configs/entities.js";

const TestDataSourceOptions: DataSourceOptions = {
    type: 'postgres',
    url: process.env.TEST_DB_URL,
    entities: Entities,
    synchronize: true,
    dropSchema: false,
    logging: false,
};

export async function createTestDataSource() {
    const dataSource = new DataSource(TestDataSourceOptions);
    await dataSource.initialize();
    return dataSource;
}


