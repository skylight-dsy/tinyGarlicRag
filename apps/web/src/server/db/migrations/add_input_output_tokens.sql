-- 添加输入/输出token字段到model_usage_log表
ALTER TABLE `model_usage_log`
ADD COLUMN `input_tokens` INT NOT NULL DEFAULT 0,
ADD COLUMN `output_tokens` INT NOT NULL DEFAULT 0;
