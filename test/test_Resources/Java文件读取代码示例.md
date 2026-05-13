# Java 文件读取与验证代码示例

## 1. 使用 BufferedReader 读取文本文件

```java
import java.io.BufferedReader;
import java.io.FileReader;
import java.io.IOException;

public class FileReadExample {
    public static void main(String[] args) {
        String filePath = "data.txt";

        try (BufferedReader reader = new BufferedReader(new FileReader(filePath))) {
            String line;
            StringBuilder content = new StringBuilder();

            while ((line = reader.readLine()) != null) {
                content.append(line).append("\n");
            }

            // 验证文件内容是否为空
            String fileContent = content.toString().trim();
            if (fileContent.isEmpty()) {
                System.out.println("警告：文件内容为空！");
            } else {
                System.out.println("文件内容读取成功，共 " + fileContent.length() + " 个字符");
                System.out.println(fileContent);
            }

        } catch (IOException e) {
            System.out.println("文件读取失败：" + e.getMessage());
        }
    }
}
```

## 2. 使用 Files 工具类读取文件

```java
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;

public class FilesReadExample {
    public static String readFile(String filePath) throws Exception {
        Path path = Paths.get(filePath);

        // 检查文件是否存在
        if (!Files.exists(path)) {
            throw new RuntimeException("文件不存在：" + filePath);
        }

        // 检查文件是否为空
        if (Files.size(path) == 0) {
            System.out.println("文件为空");
            return "";
        }

        // 读取所有行
        List<String> lines = Files.readAllLines(path);
        return String.join("\n", lines);
    }

    public static void main(String[] args) {
        try {
            String content = readFile("test.txt");
            if (content != null && !content.isEmpty()) {
                System.out.println("读取成功：" + content);
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}
```

## 3. 文件验证工具类

```java
public class FileValidator {

    public static boolean isNotEmpty(String content) {
        return content != null && !content.trim().isEmpty();
    }

    public static boolean hasMinLength(String content, int minLength) {
        return isNotEmpty(content) && content.length() >= minLength;
    }

    public static boolean containsKeyword(String content, String keyword) {
        return isNotEmpty(content) && content.contains(keyword);
    }
}
```
