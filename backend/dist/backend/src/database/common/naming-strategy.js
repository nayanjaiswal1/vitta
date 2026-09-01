"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SnakeNamingStrategy = void 0;
const typeorm_1 = require("typeorm");
const StringUtils_1 = require("typeorm/util/StringUtils");
class SnakeNamingStrategy extends typeorm_1.DefaultNamingStrategy {
    tableName(targetName, userSpecifiedName) {
        return userSpecifiedName ?? (0, StringUtils_1.snakeCase)(targetName);
    }
    columnName(propertyName, customName, embeddedPrefixes) {
        const prefix = embeddedPrefixes.length ? (0, StringUtils_1.snakeCase)(embeddedPrefixes.join('_')) + '_' : '';
        return prefix + (customName ?? (0, StringUtils_1.snakeCase)(propertyName));
    }
    relationName(propertyName) {
        return (0, StringUtils_1.snakeCase)(propertyName);
    }
    joinColumnName(relationName, referencedColumnName) {
        return (0, StringUtils_1.snakeCase)(relationName + '_' + referencedColumnName);
    }
    joinTableName(firstTableName, secondTableName, _firstPropertyName, _secondPropertyName) {
        return (0, StringUtils_1.snakeCase)(firstTableName + '_' + secondTableName);
    }
    joinTableColumnName(tableName, propertyName, columnName) {
        return (0, StringUtils_1.snakeCase)(tableName + '_' + (columnName ?? propertyName));
    }
    primaryKeyName(tableOrName, columnNames) {
        const table = typeof tableOrName === 'string' ? tableOrName : tableOrName.name;
        return `pk_${table}__${columnNames.join('_')}`;
    }
    foreignKeyName(tableOrName, columnNames, _referencedTablePath, _referencedColumnNames) {
        const table = typeof tableOrName === 'string' ? tableOrName : tableOrName.name;
        return `fk_${table}__${columnNames.join('_')}`;
    }
    uniqueConstraintName(tableOrName, columnNames) {
        const table = typeof tableOrName === 'string' ? tableOrName : tableOrName.name;
        return `uq_${table}__${columnNames.join('_')}`;
    }
    indexName(tableOrName, columnNames, where) {
        const table = typeof tableOrName === 'string' ? tableOrName : tableOrName.name;
        const partial = where ? '__partial' : '';
        return `ix_${table}__${columnNames.join('_')}${partial}`;
    }
    checkConstraintName(tableOrName, expression, isEnum) {
        const table = typeof tableOrName === 'string' ? tableOrName : tableOrName.name;
        const hash = Math.abs(this.hash(expression)).toString(36).slice(0, 6);
        return `${isEnum ? 'enum_' : 'ck_'}${table}__${hash}`;
    }
    hash(s) {
        let h = 0;
        for (let i = 0; i < s.length; i++) {
            h = (h << 5) - h + s.charCodeAt(i);
            h |= 0;
        }
        return h;
    }
}
exports.SnakeNamingStrategy = SnakeNamingStrategy;
//# sourceMappingURL=naming-strategy.js.map