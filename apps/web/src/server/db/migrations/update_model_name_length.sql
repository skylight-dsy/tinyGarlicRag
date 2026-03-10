-- 修改模型名称字段长度从10增加到50
ALTER TABLE `model` MODIFY COLUMN `name` VARCHAR(50) NOT NULL;
