-- 添加健康检查相关字段
ALTER TABLE `model` 
ADD COLUMN `health_check_interval` INT NULL DEFAULT 60 COMMENT '健康检查间隔（分钟），NULL表示不启用',
ADD COLUMN `last_health_check` DATETIME(6) NULL COMMENT '最后健康检查时间',
ADD COLUMN `health_status` VARCHAR(20) NULL DEFAULT 'unknown' COMMENT '健康状态: healthy/unhealthy/unknown';
