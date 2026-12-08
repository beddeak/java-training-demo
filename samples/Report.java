import java.util.List;

// Prints test rows as a JSON array so verify.mjs can record them.
final class Report {
    private Report() {}

    static String row(String name, String input, String expected, String actual, boolean passed) {
        return "{\"name\":" + q(name) + ",\"input\":" + q(input) + ",\"expected\":" + q(expected)
            + ",\"actual\":" + q(actual) + ",\"passed\":" + passed + "}";
    }

    static void print(List<String> rows) {
        System.out.println("[" + String.join(",", rows) + "]");
    }

    static String quoted(String s) {
        return "\"" + s.replace("\\", "\\\\").replace("\"", "\\\"") + "\"";
    }

    private static String q(String s) {
        StringBuilder b = new StringBuilder("\"");
        for (char c : s.toCharArray()) {
            switch (c) {
                case '"' -> b.append("\\\"");
                case '\\' -> b.append("\\\\");
                case '\n' -> b.append("\\n");
                default -> {
                    if (c < 0x20) b.append(String.format("\\u%04x", (int) c));
                    else b.append(c);
                }
            }
        }
        return b.append('"').toString();
    }
}
