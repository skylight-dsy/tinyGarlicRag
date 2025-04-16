/* eslint-disable @stylistic/max-len */
import { Migration } from "@mikro-orm/migrations";

export class Migration20250415091800 extends Migration {

  async up(): Promise<void> {
    this.addSql("create table `conversation_list` (`id` int unsigned not null auto_increment primary key, `knowledge_base_id` int not null, `conversation_name` varchar(255) not null, `user_id` int not null, `create_time` DATETIME(6) not null default current_timestamp(6), `remote_conversation_id` varchar(255) not null, `api_key` varchar(255) null, `dialog_id` varchar(255) null) default character set utf8mb4 engine = InnoDB;");

    this.addSql("create table `knowledge_base` (`id` int unsigned not null auto_increment primary key, `name` varchar(255) not null, `description` varchar(255) null, `knowledge_base_id` varchar(255) null, `user_id` int not null, `create_time` DATETIME(6) not null default current_timestamp(6), `cover_image` longtext null, `update_time` DATETIME(6) not null default current_timestamp(6), `is_published` tinyint(1) not null default true, `permission` varchar(255) not null default 'team') default character set utf8mb4 engine = InnoDB;");

    this.addSql("create table `knowledge_base_llm` (`id` int unsigned not null auto_increment primary key, `llm_id` varchar(255) not null default 'gpt-4o', `llm_setting` json null, `quote` tinyint(1) null, `self_rag` tinyint(1) null, `system_prompt` text null, `prologue` varchar(255) null, `empty_response` varchar(255) null, `parameters` json null, `top_n` float null, `top_k` float null, `similarity_threshold` float null, `vector_similarity_weight` float null, `use_raptor` tinyint(1) null, `prompt` text null, `max_token` float null, `threshold` float null, `max_cluster` int null, `random_seed` int null, `parser_id` varchar(255) null, `knowledge_base_id` int unsigned not null, `create_time` DATETIME(6) not null default current_timestamp(6), `update_time` DATETIME(6) not null default current_timestamp(6), `permission` varchar(255) null default 'team', `embed_model` varchar(255) null default 'BAAI/bge-large-zh-v1.5') default character set utf8mb4 engine = InnoDB;");
    this.addSql("alter table `knowledge_base_llm` add unique `knowledge_base_llm_knowledge_base_id_unique`(`knowledge_base_id`);");

    this.addSql("create table `token_speed` (`id` int unsigned not null auto_increment primary key, `knowledge_base_id` int not null, `conversation_create_time` DATETIME(6) not null default current_timestamp(6), `token_generation_speed` int not null) default character set utf8mb4 engine = InnoDB;");

    this.addSql("create table `user` (`id` int unsigned not null auto_increment primary key, `name` varchar(255) not null, `identity` varchar(255) not null, `role` enum('USER', 'LIBRARY_ADMIN', 'ADMIN') not null, `phone` varchar(255) not null, `email` varchar(255) not null, `password` varchar(255) not null, `delete` tinyint(1) not null default false, `create_time` DATETIME(6) not null default current_timestamp(6), `update_time` DATETIME(6) not null default current_timestamp(6), `department` varchar(255) null) default character set utf8mb4 engine = InnoDB;");

    this.addSql("create table `unsatisfactory_answer` (`id` int unsigned not null auto_increment primary key, `user_id` int unsigned not null, `question` varchar(255) not null, `unsatisfactory_answer` text not null, `knowledge_base_id` int unsigned not null, `feedback_time` DATETIME(6) not null default current_timestamp(6), `is_processed` tinyint(1) not null default false, `original_answer` text null, `updated_answer` text null) default character set utf8mb4 engine = InnoDB;");
    this.addSql("alter table `unsatisfactory_answer` add index `unsatisfactory_answer_user_id_index`(`user_id`);");
    this.addSql("alter table `unsatisfactory_answer` add index `unsatisfactory_answer_knowledge_base_id_index`(`knowledge_base_id`);");

    this.addSql("create table `unanswered_question` (`id` int unsigned not null auto_increment primary key, `user_id` int unsigned not null, `question` varchar(255) not null, `knowledge_base_id` int unsigned not null, `created_at` DATETIME(6) not null default current_timestamp(6), `is_processed` tinyint(1) not null default false) default character set utf8mb4 engine = InnoDB;");
    this.addSql("alter table `unanswered_question` add index `unanswered_question_user_id_index`(`user_id`);");
    this.addSql("alter table `unanswered_question` add index `unanswered_question_knowledge_base_id_index`(`knowledge_base_id`);");

    this.addSql("create table `satisfactory_question` (`id` int unsigned not null auto_increment primary key, `user_id` int unsigned not null, `question` longtext not null, `satisfactory_answer` longtext not null, `knowledge_base_id` int unsigned not null, `feedback_time` DATETIME(6) not null default current_timestamp(6), `is_processed` tinyint(1) not null default false) default character set utf8mb4 engine = InnoDB;");
    this.addSql("alter table `satisfactory_question` add index `satisfactory_question_user_id_index`(`user_id`);");
    this.addSql("alter table `satisfactory_question` add index `satisfactory_question_knowledge_base_id_index`(`knowledge_base_id`);");

    this.addSql("create table `operation_log` (`id` int unsigned not null auto_increment primary key, `path` varchar(255) not null, `type` varchar(255) not null, `input` varchar(255) not null, `output` varchar(255) not null, `duration_ms` int not null, `status` varchar(255) not null, `ip` varchar(255) not null, `user_id` int unsigned null, `timestamp` DATETIME(6) not null default current_timestamp(6)) default character set utf8mb4 engine = InnoDB;");
    this.addSql("alter table `operation_log` add index `operation_log_user_id_index`(`user_id`);");

    this.addSql("create table `knowledge_base_user_relation` (`id` int unsigned not null auto_increment primary key, `knowledge_base_id` int unsigned not null, `user_id` int unsigned not null, `is_admin` tinyint(1) not null, `create_time` DATETIME(6) not null default current_timestamp(6)) default character set utf8mb4 engine = InnoDB;");
    this.addSql("alter table `knowledge_base_user_relation` add index `knowledge_base_user_relation_knowledge_base_id_index`(`knowledge_base_id`);");
    this.addSql("alter table `knowledge_base_user_relation` add index `knowledge_base_user_relation_user_id_index`(`user_id`);");

    this.addSql("create table `agreement` (`id` int unsigned not null auto_increment primary key, `user_id` int unsigned not null, `agreement_content` longtext not null, `name` varchar(255) not null, `create_time` DATETIME(6) not null default current_timestamp(6), `expire_time` datetime null, `is_active` tinyint(1) not null default false) default character set utf8mb4 engine = InnoDB;");
    this.addSql("alter table `agreement` add index `agreement_user_id_index`(`user_id`);");

    this.addSql("create table `user_agreement` (`id` int unsigned not null auto_increment primary key, `user_id` int unsigned not null, `agreement_id` int unsigned not null, `sign_time` DATETIME(6) not null default current_timestamp(6), `is_agreed` tinyint(1) not null default false) default character set utf8mb4 engine = InnoDB;");
    this.addSql("alter table `user_agreement` add index `user_agreement_user_id_index`(`user_id`);");
    this.addSql("alter table `user_agreement` add index `user_agreement_agreement_id_index`(`agreement_id`);");

    this.addSql("create table `user_conversations` (`id` int unsigned not null auto_increment primary key, `user_id` int unsigned not null, `knowledge_base_id` int unsigned not null, `question` text not null, `answer` text not null, `is_processed` tinyint(1) not null default false, `conversation_id` varchar(255) not null, `think` text null, `think_time` int null, `disliked` int null, `create_time` DATETIME(6) not null default current_timestamp(6), `docs` json null) default character set utf8mb4 engine = InnoDB;");
    this.addSql("alter table `user_conversations` add index `user_conversations_user_id_index`(`user_id`);");
    this.addSql("alter table `user_conversations` add index `user_conversations_knowledge_base_id_index`(`knowledge_base_id`);");
    this.addSql("alter table `user_conversations` add index `conversation_id_idx`(`conversation_id`);");
    this.addSql("alter table `user_conversations` add index `create_time_idx`(`create_time`);");
    this.addSql("alter table `user_conversations` add index `user_id_idx`(`user_id`);");
    this.addSql("alter table `user_conversations` add index `knowledge_base_id_idx`(`knowledge_base_id`);");

    this.addSql("alter table `knowledge_base_llm` add constraint `knowledge_base_llm_knowledge_base_id_foreign` foreign key (`knowledge_base_id`) references `knowledge_base` (`id`) on update cascade on delete cascade;");

    this.addSql("alter table `unsatisfactory_answer` add constraint `unsatisfactory_answer_user_id_foreign` foreign key (`user_id`) references `user` (`id`) on update cascade;");
    this.addSql("alter table `unsatisfactory_answer` add constraint `unsatisfactory_answer_knowledge_base_id_foreign` foreign key (`knowledge_base_id`) references `knowledge_base` (`id`) on update cascade on delete cascade;");

    this.addSql("alter table `unanswered_question` add constraint `unanswered_question_user_id_foreign` foreign key (`user_id`) references `user` (`id`) on update cascade;");
    this.addSql("alter table `unanswered_question` add constraint `unanswered_question_knowledge_base_id_foreign` foreign key (`knowledge_base_id`) references `knowledge_base` (`id`) on update cascade on delete cascade;");

    this.addSql("alter table `satisfactory_question` add constraint `satisfactory_question_user_id_foreign` foreign key (`user_id`) references `user` (`id`) on update cascade;");
    this.addSql("alter table `satisfactory_question` add constraint `satisfactory_question_knowledge_base_id_foreign` foreign key (`knowledge_base_id`) references `knowledge_base` (`id`) on update cascade on delete cascade;");

    this.addSql("alter table `operation_log` add constraint `operation_log_user_id_foreign` foreign key (`user_id`) references `user` (`id`) on update cascade on delete set null;");

    this.addSql("alter table `knowledge_base_user_relation` add constraint `knowledge_base_user_relation_knowledge_base_id_foreign` foreign key (`knowledge_base_id`) references `knowledge_base` (`id`) on update cascade;");
    this.addSql("alter table `knowledge_base_user_relation` add constraint `knowledge_base_user_relation_user_id_foreign` foreign key (`user_id`) references `user` (`id`) on update cascade;");

    this.addSql("alter table `agreement` add constraint `agreement_user_id_foreign` foreign key (`user_id`) references `user` (`id`) on update cascade;");

    this.addSql("alter table `user_agreement` add constraint `user_agreement_user_id_foreign` foreign key (`user_id`) references `user` (`id`) on update cascade;");
    this.addSql("alter table `user_agreement` add constraint `user_agreement_agreement_id_foreign` foreign key (`agreement_id`) references `agreement` (`id`) on update cascade;");

    this.addSql("alter table `user_conversations` add constraint `user_conversations_user_id_foreign` foreign key (`user_id`) references `user` (`id`) on update cascade;");
    this.addSql("alter table `user_conversations` add constraint `user_conversations_knowledge_base_id_foreign` foreign key (`knowledge_base_id`) references `knowledge_base` (`id`) on update cascade on delete cascade;");
  }

  async down(): Promise<void> {
    this.addSql("alter table `knowledge_base_llm` drop foreign key `knowledge_base_llm_knowledge_base_id_foreign`;");

    this.addSql("alter table `unsatisfactory_answer` drop foreign key `unsatisfactory_answer_knowledge_base_id_foreign`;");

    this.addSql("alter table `unanswered_question` drop foreign key `unanswered_question_knowledge_base_id_foreign`;");

    this.addSql("alter table `satisfactory_question` drop foreign key `satisfactory_question_knowledge_base_id_foreign`;");

    this.addSql("alter table `knowledge_base_user_relation` drop foreign key `knowledge_base_user_relation_knowledge_base_id_foreign`;");

    this.addSql("alter table `user_conversations` drop foreign key `user_conversations_knowledge_base_id_foreign`;");

    this.addSql("alter table `unsatisfactory_answer` drop foreign key `unsatisfactory_answer_user_id_foreign`;");

    this.addSql("alter table `unanswered_question` drop foreign key `unanswered_question_user_id_foreign`;");

    this.addSql("alter table `satisfactory_question` drop foreign key `satisfactory_question_user_id_foreign`;");

    this.addSql("alter table `operation_log` drop foreign key `operation_log_user_id_foreign`;");

    this.addSql("alter table `knowledge_base_user_relation` drop foreign key `knowledge_base_user_relation_user_id_foreign`;");

    this.addSql("alter table `agreement` drop foreign key `agreement_user_id_foreign`;");

    this.addSql("alter table `user_agreement` drop foreign key `user_agreement_user_id_foreign`;");

    this.addSql("alter table `user_conversations` drop foreign key `user_conversations_user_id_foreign`;");

    this.addSql("alter table `user_agreement` drop foreign key `user_agreement_agreement_id_foreign`;");

    this.addSql("drop table if exists `conversation_list`;");

    this.addSql("drop table if exists `knowledge_base`;");

    this.addSql("drop table if exists `knowledge_base_llm`;");

    this.addSql("drop table if exists `token_speed`;");

    this.addSql("drop table if exists `user`;");

    this.addSql("drop table if exists `unsatisfactory_answer`;");

    this.addSql("drop table if exists `unanswered_question`;");

    this.addSql("drop table if exists `satisfactory_question`;");

    this.addSql("drop table if exists `operation_log`;");

    this.addSql("drop table if exists `knowledge_base_user_relation`;");

    this.addSql("drop table if exists `agreement`;");

    this.addSql("drop table if exists `user_agreement`;");

    this.addSql("drop table if exists `user_conversations`;");
  }

}
