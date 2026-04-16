# System Test Cases Summary

## Module Coverage Summary

| Module    | Module Name                  | Test Cases (TC) | Test Scenarios (TS) |
|-----------|------------------------------|----------------:|--------------------:|
| Module 1  | Query in LLM                 |               6 |                  30 |
| Module 2  | Query in KB                  |               4 |                  16 |
| Module 3  | Query in SmartReport         |               3 |                  33 |
| Module 4  | Manage in KB                 |              21 |                 130 |
| **Total** |                              |          **34** |             **209** |

---

## Document Structure and Naming Convention

This document follows a hierarchical structure with consistent naming conventions to ensure clarity and traceability.

### Structure Hierarchy

| Level | Markdown Heading | Description | Example |
|-------|------------------|-------------|---------|
| **Module** | `##` | The system or feature module under test | `## Module 1: Query in LLM` |
| **Sub-module** | `###` | Logical grouping within a module | `### 1.2 Common query in LLM` |
| **Test Case** | `#####` | A collection of test scenarios | `##### TC1.2.0.3: query_continuous_answer_long_content` |
| **Test Scenarios** | Bullet list (`-`) | Individual test scenarios | `- TC1.2.0.3-TS1: create conversation successfully` |

### Naming Convention

#### ID Components
- **M**: Module ID (sequential: 1, 2, 3...)
- **S**: Sub-module ID (use `0` when no explicit sub-module exists)
- **C**: Category ID (use `0` when no explicit category exists)
- **N**: Test Case sequence number

#### Format Examples
- **Sub-module ID**: `M.S` (e.g., `1.2`, `2.2`)
- **Category ID**: `M.S.C` (e.g., `1.2.0`, `4.4.1`)
- **Test Case ID**: `TC M.S.C.N` (e.g., `TC1.2.0.3`, `TC4.4.1.1`)
- **Test Scenario ID**: `TC M.S.C.N-TSX` (e.g., `TC1.2.0.3-TS1`)

---

## Module 1: Query in LLM

### 1.2 Sub_Module_Common_query_in_LLM

##### TC1.2.0.1: query_answer_formula_in_a_conversation
Query the LLM with a math formula question and verify the answer contains the correct formula expression.

**Test Scenarios:**
- TC1.2.0.1-TS1: Create conversation successfully (status=success, conversationId not empty)
- TC1.2.0.1-TS2: Send query and receive SSE streaming response with non-empty content
- TC1.2.0.1-TS3: Validate LLM anomaly detection (first sentence does not contain error keywords)
- TC1.2.0.1-TS4: Validate answer contains `\sqrt{1/2}` and either `0.7071` or `\sqrt{2}/2`
- TC1.2.0.1-TS5: Delete conversation successfully (status=success, message=对话删除成功)

---

##### TC1.2.0.2: query_continuous_answer_code_in_a_conversation
Query the LLM to generate Java code in two consecutive rounds and verify the response contains valid Java code.

**Test Scenarios:**
- TC1.2.0.2-TS1: Create conversation successfully
- TC1.2.0.2-TS2: First round query returns SSE response with non-empty content
- TC1.2.0.2-TS3: Validate LLM anomaly detection
- TC1.2.0.2-TS4: Validate response contains Markdown code block
- TC1.2.0.2-TS5: Validate code block is explicitly labeled as Java
- TC1.2.0.2-TS6: Delete conversation successfully

---

##### TC1.2.0.3: query_continuous_answer_long_content_in_a_conversation
Query the LLM to generate a long essay (~3000 characters) in two consecutive rounds and verify the response length exceeds 1000 characters.

**Test Scenarios:**
- TC1.2.0.3-TS1: Create conversation successfully
- TC1.2.0.3-TS2: First round query returns SSE response with content length > 1000 characters
- TC1.2.0.3-TS3: Validate LLM anomaly detection for first round
- TC1.2.0.3-TS4: Second round query (with first round answer as context) returns content length > 1000 characters
- TC1.2.0.3-TS5: Validate LLM anomaly detection for second round
- TC1.2.0.3-TS6: Delete conversation successfully

---

##### TC1.2.0.4: query_continuous_with_long_content_in_a_conversation
Send three consecutive queries each carrying a long text (~8000 characters) as context and verify the LLM handles them stably.

**Test Scenarios:**
- TC1.2.0.4-TS1: Create conversation successfully
- TC1.2.0.4-TS2: First round query with long text returns non-empty SSE content
- TC1.2.0.4-TS3: Validate LLM anomaly detection for first round
- TC1.2.0.4-TS4: Second round query with long text + previous answer returns non-empty content
- TC1.2.0.4-TS5: Validate LLM anomaly detection for second round
- TC1.2.0.4-TS6: Third round query with long text + previous answers returns non-empty content
- TC1.2.0.4-TS7: Validate LLM anomaly detection for third round
- TC1.2.0.4-TS8: Delete conversation successfully

---

##### TC1.2.0.5: query_with_whole_process
Cover the full end-to-end workflow: create conversation → send query → save record → get summary → rename → list conversations → delete.

**Test Scenarios:**
- TC1.2.0.5-TS1: Create conversation successfully
- TC1.2.0.5-TS2: Send query with long text and receive non-empty SSE content
- TC1.2.0.5-TS3: Validate LLM anomaly detection
- TC1.2.0.5-TS4: Save conversation record (status=success, message=对话记录已成功保存, id is a valid number)
- TC1.2.0.5-TS5: Rename conversation (status=success, message=对话重命名成功)
- TC1.2.0.5-TS6: List conversations and verify the renamed conversation appears with the new name
- TC1.2.0.5-TS7: Delete conversation successfully

---

##### TC1.2.0.6: send_query_continuous_in_a_conversation
Send three consecutive short-text queries in the same conversation and verify multi-turn context passing.

**Test Scenarios:**
- TC1.2.0.6-TS1: Create conversation successfully
- TC1.2.0.6-TS2: First round query ("你好") returns non-empty SSE content
- TC1.2.0.6-TS3: Validate LLM anomaly detection for first round
- TC1.2.0.6-TS4: Second round query (with first round context) returns non-empty content
- TC1.2.0.6-TS5: Validate LLM anomaly detection for second round
- TC1.2.0.6-TS6: Third round query (with previous context) returns non-empty content
- TC1.2.0.6-TS7: Validate LLM anomaly detection for third round
- TC1.2.0.6-TS8: Delete conversation successfully

---

## Module 2: Query in KB

### 2.2 Sub_Module_Common_query_in_KB

##### TC2.2.0.1: query_answer_code_in_a_conversation
Query the KB agent to generate Java code and verify the response contains valid Java code.

**Test Scenarios:**
- TC2.2.0.1-TS1: Create KB conversation successfully (status=success, conversationId and api_key not empty)
- TC2.2.0.1-TS2: Send query and receive SSE response with non-empty answer
- TC2.2.0.1-TS3: Validate LLM anomaly detection
- TC2.2.0.1-TS4: Validate Java code identified via Markdown tag or syntax features (≥2 features matched)
- TC2.2.0.1-TS5: Delete conversation successfully

---

##### TC2.2.0.2: query_answer_long_content_in_a_conversation
Query the KB agent to generate a long essay (~3000 characters) and verify the response is non-empty.

**Test Scenarios:**
- TC2.2.0.2-TS1: Create KB conversation successfully
- TC2.2.0.2-TS2: Send query and receive SSE response with non-empty answer
- TC2.2.0.2-TS3: Validate LLM anomaly detection
- TC2.2.0.2-TS4: Delete conversation successfully

---

##### TC2.2.0.3: query_with_long_content_in_a_conversation
Send a query carrying a long text (~8000 characters) to the KB agent and verify the response is non-empty.

**Test Scenarios:**
- TC2.2.0.3-TS1: Create KB conversation successfully
- TC2.2.0.3-TS2: Send query with long text and receive SSE response with non-empty answer
- TC2.2.0.3-TS3: Validate LLM anomaly detection
- TC2.2.0.3-TS4: Delete conversation successfully

---

##### TC2.2.0.4: query_with_rename_conversation
Query the KB agent and then rename the conversation, verifying the rename succeeds.

**Test Scenarios:**
- TC2.2.0.4-TS1: Create KB conversation successfully
- TC2.2.0.4-TS2: Send query and receive SSE response with non-empty answer
- TC2.2.0.4-TS3: Validate LLM anomaly detection
- TC2.2.0.4-TS4: Rename conversation (status=success, message=对话重命名成功)
- TC2.2.0.4-TS5: Delete conversation successfully

---

## Module 3: Query in SmartReport

### 3.2 Sub_SmartReport_Query_with_V3

##### TC3.2.0.1: generate_report_add_subchapters_with_v3
Use DeepSeek-V3 to generate a smart report and add a new sub-chapter ("研究结论") to the introduction chapter.

**Test Scenarios:**
- TC3.2.0.1-TS1: Create report conversation (status=success, conversationId/dialogID/llmId not empty, isDirectModelConversation=false, llmId contains deepseek-v3)
- TC3.2.0.1-TS2: Generate report outline (status 200, response time < 30s)
- TC3.2.0.1-TS3: Validate outline structure (first-level titles unique and non-empty, sections not empty)
- TC3.2.0.1-TS4: Validate section content (second-level titles and content non-empty, content length > 10)
- TC3.2.0.1-TS5: Validate core chapters exist (引言 and 结论 must be present)
- TC3.2.0.1-TS6: Validate outline depth (≥5 first-level chapters)
- TC3.2.0.1-TS7: Save conversation record (status=success, messageId returned)
- TC3.2.0.1-TS8: Add sub-chapter to introduction (success=true, response time < 300ms)
- TC3.2.0.1-TS9: Generate chapter content for all sub-sections including new "研究结论" (all non-empty, response time < 50s)
- TC3.2.0.1-TS10: Markdown format conversion completed
- TC3.2.0.1-TS11: Save essay (success=true, response time < 200ms)
- TC3.2.0.1-TS12: Delete conversation successfully

---

##### TC3.2.0.2: generate_report_with_v3
Use DeepSeek-V3 to complete the standard full smart report generation workflow.

**Test Scenarios:**
- TC3.2.0.2-TS1: Create report conversation (llmId contains deepseek-v3, isDirectModelConversation=false)
- TC3.2.0.2-TS2: Generate report outline (status 200, response time < 20s)
- TC3.2.0.2-TS3: Validate outline structure (titles unique, sections non-empty, content length > 10)
- TC3.2.0.2-TS4: Validate core chapters exist (引言 and 结论)
- TC3.2.0.2-TS5: Validate outline depth (≥5 first-level chapters)
- TC3.2.0.2-TS6: Save conversation record (status=success, messageId returned)
- TC3.2.0.2-TS7: Save report outline edit (success=true, response time < 300ms)
- TC3.2.0.2-TS8: Generate chapter content (研究背景/问题陈述/研究目标 all non-empty, response time < 50s)
- TC3.2.0.2-TS9: Markdown format conversion completed
- TC3.2.0.2-TS10: Save essay (success=true, response time < 200ms)
- TC3.2.0.2-TS11: Delete conversation successfully

---

### 3.3 Sub_SmartReport_Query_with_R1

##### TC3.3.0.1: generate_report_with_r1
Use DeepSeek-R1 to complete the full smart report generation workflow.

**Test Scenarios:**
- TC3.3.0.1-TS1: Create report conversation (llmId contains deepseek-r1, isDirectModelConversation=false)
- TC3.3.0.1-TS2: Generate report outline (status 200, response time < 30s)
- TC3.3.0.1-TS3: Validate outline structure (titles unique, sections non-empty, content length > 10)
- TC3.3.0.1-TS4: Validate core chapters exist (引言 and 结论)
- TC3.3.0.1-TS5: Validate outline depth (≥5 first-level chapters)
- TC3.3.0.1-TS6: Save conversation record (status=success, messageId returned)
- TC3.3.0.1-TS7: Save report outline edit (success=true, response time < 300ms)
- TC3.3.0.1-TS8: Generate chapter content (研究背景/问题陈述/研究目标 all non-empty, response time < 50s)
- TC3.3.0.1-TS9: Markdown format conversion completed
- TC3.3.0.1-TS10: Save essay (success=true, response time < 200ms)
- TC3.3.0.1-TS11: Delete conversation successfully

---

## Module 4: Manage in KB

### 4.2 Sub_Module_Create_KB

##### TC4.2.0.1: createKB
Create a knowledge base (KB), configure its LLM settings, upload a file, and publish it.

**Test Scenarios:**
- TC4.2.0.1-TS1: Create KB successfully (status=success, message=智能体创建成功)
- TC4.2.0.1-TS2: Update KB basic info (status=success, message=智能体更新成功, knowledgeBaseId matches)
- TC4.2.0.1-TS3: Update KB LLM configuration (status=success, message=LLM配置更新成功)
- TC4.2.0.1-TS4: Upload file to KB (kb_id matches, name matches, parser_id=book, retcode=0)
- TC4.2.0.1-TS5: Publish KB (status=success, permission=public, message contains 审核)

---

### 4.3 Sub_Module_Publish_and_unPublish_KB

##### TC4.3.0.1: KB_publish_and_unPublish_me
Publish and unpublish a KB with "me" (private) permission.

**Test Scenarios:**
- TC4.3.0.1-TS1: Create KB successfully
- TC4.3.0.1-TS2: Set KB permission to "me" (message=智能体权限已修改为仅自己)
- TC4.3.0.1-TS3: Publish KB (status=success, message=智能体已发布)
- TC4.3.0.1-TS4: Verify KB is published (isPublished=true, permission=me, name/description correct)
- TC4.3.0.1-TS5: Unpublish KB (status=success, message=智能体已取消发布)
- TC4.3.0.1-TS6: Verify KB is unpublished (isPublished=false)
- TC4.3.0.1-TS7: Delete KB successfully

---

##### TC4.3.0.2: KB_publish_and_unPublish_team
Publish and unpublish a KB with "team" permission.

**Test Scenarios:**
- TC4.3.0.2-TS1: Create KB successfully
- TC4.3.0.2-TS2: Set KB permission to "team" (message=智能体权限已修改为团队)
- TC4.3.0.2-TS3: Publish KB (status=success, message=智能体已发布)
- TC4.3.0.2-TS4: Verify KB is published (isPublished=true, permission=team, name/description correct)
- TC4.3.0.2-TS5: Unpublish KB (status=success, message=智能体已取消发布)
- TC4.3.0.2-TS6: Verify KB is unpublished (isPublished=false)
- TC4.3.0.2-TS7: Delete KB successfully

---

##### TC4.3.0.3: KB_publish_public_approveAudit
Publish a KB with "public" permission and verify the admin approval audit flow.

**Test Scenarios:**
- TC4.3.0.3-TS1: Create KB successfully
- TC4.3.0.3-TS2: Set KB permission to "public" (message=智能体权限已修改为公开，已提交审核)
- TC4.3.0.3-TS3: Attempt to publish while under review returns 403 (message=智能体正在审核中)
- TC4.3.0.3-TS4: Admin approves audit (status=success, message=审核通过成功)
- TC4.3.0.3-TS5: Verify KB is published (isPublished=true, permission=public, name/description correct)
- TC4.3.0.3-TS6: Delete KB successfully

---

##### TC4.3.0.4: KB_publish_and_unPublish_public_uponApproval
Unpublish and re-publish a public KB that has already been approved.

**Test Scenarios:**
- TC4.3.0.4-TS1: Unpublish approved public KB (status=success, message=智能体已取消发布)
- TC4.3.0.4-TS2: Verify KB is unpublished (isPublished=false)
- TC4.3.0.4-TS3: Re-publish KB (status=success, message=智能体已发布)
- TC4.3.0.4-TS4: Verify KB is published again (isPublished=true)
- TC4.3.0.4-TS5: Delete KB successfully

---

##### TC4.3.0.5: KB_publish_public_rejectAudit
Publish a KB with "public" permission and verify the admin rejection audit flow, then re-submit and approve.

**Test Scenarios:**
- TC4.3.0.5-TS1: Create KB successfully
- TC4.3.0.5-TS2: Set KB permission to "public" (message=智能体权限已修改为公开，已提交审核)
- TC4.3.0.5-TS3: Verify KB is not published (isPublished=false)
- TC4.3.0.5-TS4: Attempt to publish while under review returns 403
- TC4.3.0.5-TS5: Admin rejects audit (status=success, message=审核拒绝成功)
- TC4.3.0.5-TS6: Verify KB is still not published (isPublished=false)
- TC4.3.0.5-TS7: Re-submit for public approval (status=pending, needAudit=true)
- TC4.3.0.5-TS8: Attempt to publish while under review again returns 403
- TC4.3.0.5-TS9: Admin approves audit (status=success, message=审核通过成功)
- TC4.3.0.5-TS10: Verify KB is published (isPublished=true, permission=public)
- TC4.3.0.5-TS11: Delete KB successfully

---

### 4.4 Sub_Module_Modify_KB

##### TC4.4.1.1: KB_permission_for_only_yourself
Set KB permission to "me" (only yourself) and verify the permission and member list.

**Test Scenarios:**
- TC4.4.1.1-TS1: Create KB successfully
- TC4.4.1.1-TS2: Set permission to "me" (status=success, message contains 仅自己, knowledgeBaseId matches)
- TC4.4.1.1-TS3: Verify permission is "me" and member identity matches testUserName
- TC4.4.1.1-TS4: Delete KB successfully

---

##### TC4.4.1.2: KB_permission_for_public
Set KB permission to "public" and verify the permission and member list.

**Test Scenarios:**
- TC4.4.1.2-TS1: Create KB successfully
- TC4.4.1.2-TS2: Set permission to "public" (status=success, message contains 公开)
- TC4.4.1.2-TS3: Verify permission is "public" and member identity matches testUserName
- TC4.4.1.2-TS4: Delete KB successfully

---

##### TC4.4.1.3: KB_permission_remove_yourself
Set KB permission to "team", then attempt to remove yourself from the team (expect 400 error).

**Test Scenarios:**
- TC4.4.1.3-TS1: Create KB successfully
- TC4.4.1.3-TS2: Set permission to "team" (status=success, message contains 团队)
- TC4.4.1.3-TS3: Verify permission is "team" and member identity matches testUserName
- TC4.4.1.3-TS4: Attempt to remove yourself returns 400 (httpStatus=400, error code=-32600)
- TC4.4.1.3-TS5: Verify member list still contains testUserName after failed removal
- TC4.4.1.3-TS6: Delete KB successfully

---

##### TC4.4.1.4: KB_permission_add_user_in_team
Set KB permission to "team" and add a new user to the team.

**Test Scenarios:**
- TC4.4.1.4-TS1: Create KB successfully
- TC4.4.1.4-TS2: Set permission to "team" (status=success, message contains 团队)
- TC4.4.1.4-TS3: Verify permission is "team", testAdduser not yet in member list
- TC4.4.1.4-TS4: Search for non-existent user returns empty data (totalCount=0)
- TC4.4.1.4-TS5: Search for existing user returns correct user (code=SUCCESS, identity matches testAdduser)
- TC4.4.1.4-TS6: Add user to team (message contains 成功添加)
- TC4.4.1.4-TS7: Verify testAdduser is now in member list
- TC4.4.1.4-TS8: Delete KB successfully

---

##### TC4.4.1.5: KB_permission_remove_user_in_team
Set KB permission to "team", add a user, then remove that user from the team.

**Test Scenarios:**
- TC4.4.1.5-TS1: Create KB successfully
- TC4.4.1.5-TS2: Set permission to "team" and verify
- TC4.4.1.5-TS3: Add user to team (message contains 成功添加)
- TC4.4.1.5-TS4: Verify testAdduser is in member list
- TC4.4.1.5-TS5: Remove user from team (success=true, message contains 成功移除)
- TC4.4.1.5-TS6: Verify testAdduser is no longer in member list
- TC4.4.1.5-TS7: Delete KB successfully

---

##### TC4.4.1.6: KB_permission_search_someone_in_team
Set KB permission to "team" and test searching for users (both non-existent and existing).

**Test Scenarios:**
- TC4.4.1.6-TS1: Create KB successfully
- TC4.4.1.6-TS2: Set permission to "team" and verify
- TC4.4.1.6-TS3: Search for non-existent user returns empty data (totalCount=0, currentPage=1)
- TC4.4.1.6-TS4: Search for existing user returns correct result (totalCount=1, identity matches testUserName)
- TC4.4.1.6-TS5: Delete KB successfully

---

##### TC4.4.1.7: KB_permission_set_unset_kbadmin_in_team
Set KB permission to "team", add a user, then set and unset that user as KB admin.

**Test Scenarios:**
- TC4.4.1.7-TS1: Create KB successfully
- TC4.4.1.7-TS2: Set permission to "team" and verify
- TC4.4.1.7-TS3: Add user to team (message contains 成功添加)
- TC4.4.1.7-TS4: Set user as KB admin (success=true, message contains 成功设置, succeeded contains addUserId)
- TC4.4.1.7-TS5: Verify testAdduser has role=智能体管理员 in member list
- TC4.4.1.7-TS6: Unset user as KB admin (message contains 成功移除, succeeded contains addUserId)
- TC4.4.1.7-TS7: Verify testAdduser role is back to regular user
- TC4.4.1.7-TS8: Delete KB successfully

---

##### TC4.4.2.1: KB_publishMe_update
Update the configuration of a published "me" KB and verify the changes.

**Test Scenarios:**
- TC4.4.2.1-TS1: Create KB successfully
- TC4.4.2.1-TS2: Set permission to "me" and publish KB
- TC4.4.2.1-TS3: Update KB basic info (status=success, message=智能体更新成功, knowledgeBaseId matches)
- TC4.4.2.1-TS4: Update KB LLM configuration (status=success, message=LLM配置更新成功)
- TC4.4.2.1-TS5: Verify updated KB info (name, description, llmSetting.temperature, permission=me correct)
- TC4.4.2.1-TS6: Verify KB is still published (isPublished=true)
- TC4.4.2.1-TS7: Delete KB successfully

---

##### TC4.4.2.2: KB_publishPublic_update
Update the configuration of a published "public" KB and verify re-audit is triggered.

**Test Scenarios:**
- TC4.4.2.2-TS1: Create KB successfully
- TC4.4.2.2-TS2: Set permission to "public" and complete audit approval
- TC4.4.2.2-TS3: Update KB basic info (status=pending, message=智能体更新成功，由于修改了关键信息，公开智能体需要重新审核)
- TC4.4.2.2-TS4: Attempt to publish while under re-review returns 403
- TC4.4.2.2-TS5: Update KB LLM configuration (status=success, message=LLM配置更新成功)
- TC4.4.2.2-TS6: Admin approves re-audit (status=success, message=审核通过成功)
- TC4.4.2.2-TS7: Verify updated KB info (name, description, llmSetting, permission=public correct)
- TC4.4.2.2-TS8: Verify KB is not published after update (isPublished=false)
- TC4.4.2.2-TS9: Delete KB successfully

---

##### TC4.4.2.3: KB_publishTeam_update
Update the configuration of a published "team" KB and verify the changes.

**Test Scenarios:**
- TC4.4.2.3-TS1: Create KB successfully
- TC4.4.2.3-TS2: Set permission to "team" and publish KB
- TC4.4.2.3-TS3: Update KB basic info (status=success, message=智能体更新成功)
- TC4.4.2.3-TS4: Update KB LLM configuration (status=success, message=LLM配置更新成功)
- TC4.4.2.3-TS5: Verify updated KB info (name, description, llmSetting.temperature, permission=team correct)
- TC4.4.2.3-TS6: Verify KB is still published (isPublished=true)
- TC4.4.2.3-TS7: Delete KB successfully

---

##### TC4.4.2.4: KB_UnpublishMe_update
Update the configuration of an unpublished "me" KB and verify the changes.

**Test Scenarios:**
- TC4.4.2.4-TS1: Create KB successfully
- TC4.4.2.4-TS2: Set permission to "me" (KB not published)
- TC4.4.2.4-TS3: Update KB basic info (status=success, message=智能体更新成功)
- TC4.4.2.4-TS4: Update KB LLM configuration (status=success, message=LLM配置更新成功)
- TC4.4.2.4-TS5: Verify updated KB info (name, description, llmSetting.temperature=0.2, permission=me correct)
- TC4.4.2.4-TS6: Verify KB is not published (isPublished=false)
- TC4.4.2.4-TS7: Delete KB successfully

---

##### TC4.4.2.5: KB_UnpublishPublic_update
Update the configuration of an unpublished "public" KB and verify the changes.

**Test Scenarios:**
- TC4.4.2.5-TS1: Create KB successfully
- TC4.4.2.5-TS2: Set permission to "public" (KB not published)
- TC4.4.2.5-TS3: Update KB basic info (status=success, message=智能体更新成功)
- TC4.4.2.5-TS4: Update KB LLM configuration (status=success, message=LLM配置更新成功)
- TC4.4.2.5-TS5: Verify updated KB info (name, description, llmSetting.temperature=0.2, permission=public correct)
- TC4.4.2.5-TS6: Verify KB is not published (isPublished=false)
- TC4.4.2.5-TS7: Delete KB successfully

---

##### TC4.4.2.6: KB_UnpublishTeam_update
Update the configuration of an unpublished "team" KB and verify the changes.

**Test Scenarios:**
- TC4.4.2.6-TS1: Create KB successfully
- TC4.4.2.6-TS2: Set permission to "team" (KB not published)
- TC4.4.2.6-TS3: Update KB basic info (status=success, message=智能体更新成功)
- TC4.4.2.6-TS4: Update KB LLM configuration (status=success, message=LLM配置更新成功)
- TC4.4.2.6-TS5: Verify updated KB info (name, description, llmSetting.temperature, permission=team correct)
- TC4.4.2.6-TS6: Verify KB is not published (isPublished=false)
- TC4.4.2.6-TS7: Delete KB successfully

---

##### TC4.4.3.1: createKB_and_upload_file
Create a KB for dataset scenarios, verify initial document list is empty, upload one file, and verify the uploaded document metadata.

**Test Scenarios:**
- TC4.4.3.1-TS1: Create KB successfully (status=success, message=智能体创建成功, save KBIdForUpload and remoteIdForUpload)
- TC4.4.3.1-TS2: Verify initial document list is empty (data=[], total=0, page=1, pageSize=15, totalPages=0, isSearchResult=false)
- TC4.4.3.1-TS3: Upload file successfully (retcode=0, retmsg=success, kb_id matches, name=二十届三中全会.txt, save docIdForUpload)
- TC4.4.3.1-TS4: Verify document list after upload (document count=1, id/name/kb_id/parser_id/status correct, total=1, pagination correct)

---

##### TC4.4.3.2: change_FileStatus
Change the enabled/disabled status of a file in the KB dataset and verify the status change.

**Test Scenarios:**
- TC4.4.3.2-TS1: Disable file (status=success, message=文档状态更改成功, data=true)
- TC4.4.3.2-TS2: Verify file list shows file status=0 (disabled) and total=0
- TC4.4.3.2-TS3: Enable file (status=success, message=文档状态更改成功, data=true)
- TC4.4.3.2-TS4: Verify file list shows file status=1 (enabled) and total=1

---

##### TC4.4.3.3: change_parsingMethod
Change the parsing method of a file in the KB dataset and verify the change.

**Test Scenarios:**
- TC4.4.3.3-TS1: Change parsing method (status=success, message=文档解析方式更改成功, success=true)
- TC4.4.3.3-TS2: Verify file list shows updated parser_id=naive and file status=1

---

##### TC4.4.3.4: download_file
Download a file from the KB dataset and verify the download succeeds.

**Test Scenarios:**
- TC4.4.3.4-TS1: Download file returns status 200
- TC4.4.3.4-TS2: Response time is within 5000ms

---

##### TC4.4.3.5: rename_file
Rename a file in the KB dataset and verify the rename succeeds.

**Test Scenarios:**
- TC4.4.3.5-TS1: Rename file (status=success, message=文档重命名成功, success=true)

---

##### TC4.4.3.6: reparse_file
Re-parse a file in the KB dataset and verify the re-parse succeeds.

**Test Scenarios:**
- TC4.4.3.6-TS1: Re-parse file (status=success, message=文档解析成功, data=true)
- TC4.4.3.6-TS2: Verify file list shows file with updated parser_id and status=1

---

##### TC4.4.3.7: search_documents
Search for documents in the KB dataset and verify the search results.

**Test Scenarios:**
- TC4.4.3.7-TS1: Upload a second file to KB (kb_id matches, retcode=0)
- TC4.4.3.7-TS2: Verify file list shows 2 documents with correct names and status
- TC4.4.3.7-TS3: Search documents by keyword returns matching results (isSearchResult=true, total=1, doc name matches)
- TC4.4.3.7-TS4: Verify search query field is correct

---

##### TC4.4.3.8: deleteFile_and_deleteKb
Delete the target file from KB dataset, then delete the KB, and verify both cleanup actions succeed.

**Test Scenarios:**
- TC4.4.3.8-TS1: Delete file successfully (status=success, response code=200, response time < 400ms)
- TC4.4.3.8-TS2: Delete KB successfully (status=success, message=智能体及其关联记录删除成功, response code=200, response time < 500ms)

---

### 4.6 Sub_Module_Delete_KB

##### TC4.6.0.1: deleteKB
Delete a KB and verify the deletion, then verify the KB no longer exists.

**Test Scenarios:**
- TC4.6.0.1-TS1: Delete KB successfully (status=success, message=智能体及其关联记录删除成功, response time < 500ms)
- TC4.6.0.1-TS2: Query deleted KB returns 404 (message=智能体未找到)
