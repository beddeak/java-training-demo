// Demo problems written for the public demo. Text uses `backticks` for inline code.
// Hints and reviews are prepared in advance and shown as simulated AI output.
export const problems = [
  {
    id: 'average-score',
    title: 'Average Score',
    difficulty: 'Easy',
    concepts: ['Integer division', 'Edge cases'],
    summary: 'Return the mean of an int array without losing the fractional part.',
    signature: 'static double average(int[] scores)',
    statement: [
      'A gradebook stores scores as whole numbers. Implement `average` so it returns the arithmetic mean of `scores` as a `double`.',
    ],
    rules: [
      'Return the exact mean. Do not round.',
      'If `scores` is empty, return `0.0`.',
      '`scores` is never `null`.',
    ],
    hint: [
      'Two failures share a pattern. `averageWithFraction` expected `1.5` but got `1.0`, and `averageOfUnevenTotal` lost its fractional part too. The value is cut to a whole number before the method returns it.',
      'Look at the last line. `sum` and `scores.length` are both `int`. What type does Java produce when it divides one `int` by another, and at what point does that result become a `double`?',
      '`emptyArrayReturnsZero` is a separate problem: it throws `java.lang.ArithmeticException: / by zero`. What should the method do before it divides?',
    ],
    review: [
      'Casting `sum` to `double` before the division makes Java use floating-point division, so `1.5` survives.',
      'The guard clause returns `0.0` before any division happens. Without it, `(double) 0 / 0` would produce `NaN` instead of throwing, which still would not match the required `0.0`.',
      'Declaring `sum` as `long` is a good habit. An `int` total overflows once it passes 2,147,483,647.',
    ],
    explanation: {
      wrong: '`sum / scores.length` divides two `int` values, so Java performs integer division and drops the fraction. The `int` result is widened to `double` only afterwards, when it is returned. For an empty array, integer division by zero throws `ArithmeticException`.',
      fix: 'Return `0.0` first when the array is empty. Then make one operand a `double` with `(double) sum / scores.length`. The cast applies to `sum` before the division, so the whole expression is evaluated in floating point.',
      remember: '`(double) (sum / scores.length)` does not help. The parentheses make the integer division happen first, and the cast only converts the already truncated result.',
      complexity: 'O(n) time, O(1) extra space.',
    },
  },
  {
    id: 'count-word',
    title: 'Count a Word',
    difficulty: 'Easy',
    concepts: ['String equality', 'Regex split'],
    summary: 'Count whole-word matches in a sentence, ignoring case and punctuation.',
    signature: 'static int countWord(String text, String word)',
    statement: [
      'Implement `countWord` so it returns how many times `word` appears in `text` as a whole word.',
    ],
    rules: [
      'Matching ignores case: `The` and `the` are the same word.',
      'A word is a run of the letters `A` to `Z` or `a` to `z`. Spaces, digits and punctuation separate words.',
      '`word` contains only letters. `text` may be empty.',
    ],
    hint: [
      'Every test that expects a match returns `0`. The only passing test is `emptyTextHasNoMatches`, which expects `0` anyway. So the comparison inside the loop never succeeds, even for `"the"` against `"the"`.',
      'What does `==` compare when both sides are `String` objects? The tokens come from `split`, which builds new `String` objects while the program runs.',
      'Once matches are found, check the remaining tests: what does `split(" ")` return for `"Stop. Look, listen: stop!"`, and should `"Stop."` count as `"stop"`?',
    ],
    review: [
      '`equalsIgnoreCase` compares the characters and ignores case, which covers `ignoresCase` without lowercasing every token.',
      'Splitting on `[^A-Za-z]+` treats any run of non-letters as one separator, so `"Stop."` becomes `"Stop"`.',
      'To support accented letters such as `é`, split on the regex `\\P{L}+` instead (written `"\\\\P{L}+"` in Java source). It keeps every Unicode letter.',
    ],
    explanation: {
      wrong: '`token == word` asks whether both variables point to the same object. `split` creates new `String` objects, so the references differ even when the characters match. Splitting on a single space also leaves punctuation attached, so `"Stop."` could never match `"stop"`.',
      fix: 'Compare contents with `equals`, or with `equalsIgnoreCase` when case should not matter. Split on a regular expression that matches any run of non-letters.',
      remember: '`==` can appear to work with string literals because Java reuses identical literals from one shared pool. Strings built at run time, such as the results of `split`, `substring` or user input, expose the bug.',
      complexity: 'O(n) time in the length of `text`.',
    },
  },
  {
    id: 'second-largest',
    title: 'Second Largest Value',
    difficulty: 'Medium',
    concepts: ['Arrays', 'Edge cases', 'OptionalInt'],
    summary: 'Find the second-largest distinct value, and report when there is none.',
    signature: 'static OptionalInt secondLargest(int[] nums)',
    statement: [
      'Implement `secondLargest` so it returns the second-largest distinct value in `nums`.',
    ],
    rules: [
      'Duplicates count once: for `[5, 5, 3]` the answer is `3`.',
      'Return `OptionalInt.empty()` when `nums` has fewer than two distinct values.',
      'Do not modify `nums`. The caller keeps using the array.',
      '`nums` is never `null`.',
    ],
    hint: [
      'Two tests pass and four fail, and the failures have different causes.',
      '`duplicatesOfLargest` and `allEqualHasNoSecond` return a value equal to the largest one. After sorting, is the element at `nums.length - 2` always different from the last element?',
      '`singleElementHasNoSecond` throws `ArrayIndexOutOfBoundsException` at index `-1`. Which inputs have no second-largest value, and what should the method return for them?',
      '`doesNotModifyInput` fails because `Arrays.sort` reorders the caller\'s array in place. Can you find the answer in one pass that only reads `nums`?',
    ],
    review: [
      'One pass that tracks the largest and second-largest values runs in O(n) and leaves `nums` untouched.',
      'The condition `n < first` skips duplicates of the current largest value, which fixes `[5, 5, 3]`.',
      'Using `null` for "not seen yet" works here because each comparison unboxes the `Integer` to an `int`. Comparing two `Integer` objects with `==` would bring back the reference bug from Count a Word.',
    ],
    explanation: {
      wrong: 'Reading `nums[nums.length - 2]` after sorting assumes there are at least two elements and that the last two differ. A one-element array breaks the first assumption and duplicates break the second. `Arrays.sort` also sorts the caller\'s array in place.',
      fix: 'Scan the array once. Keep the largest value seen so far and the largest value strictly below it. A new maximum moves the old maximum down to second place.',
      remember: 'List the edge cases before you write code: duplicates, all values equal, a single element, negative values.',
      complexity: 'O(n) time, O(1) extra space. A stream with `distinct()` and `sorted()` also works, but it takes O(n log n).',
    },
  },
];
