export const BUILT_IN_LESSON_IMAGES = [
  { id: 'math', label: 'Maths Storybook Desk', url: '/lessons/math-buddy.jpg' },
  { id: 'science-nature', label: 'Science Plants & Nature', url: '/lessons/science-nature.jpg' },
  { id: 'science-space', label: 'Earth, Space & Physics', url: '/lessons/science-space.jpg' },
  { id: 'english', label: 'English Owl & Storybook', url: '/lessons/english-grammar.jpg' }
];

const CORE_LESSONS = {
  numbers: {
    visualType: 'place-value',
    defaultImageUrl: '/lessons/math-buddy.jpg',
    keyFormula: 'Place Value = Face Value × Position Value (1, 10, 100, 1000...)',
    scenes: [
      {
        tag: 'Concept',
        title: 'Understanding Place Value & Face Value',
        narration: 'Every digit in a number has two values: its face value, which never changes, and its place value, which depends on its position.',
        caption: 'In 4,352: Face value of 3 is always 3, while its place value is 3 hundreds = 300.',
        bullets: ['Units (Ones) = × 1', 'Tens = × 10', 'Hundreds = × 100', 'Thousands = × 1,000'],
        imageUrl: '/lessons/math-buddy.jpg',
        visualData: { digits: ['4', '3', '5', '2'], labels: ['Th', 'H', 'T', 'O'], highlightIdx: 1 }
      },
      {
        tag: 'Visual Rule',
        title: 'Expanded Form Makes Comparing Easy',
        narration: 'Write big numbers in expanded form from left to right. Comparing the leftmost place value first solves comparison questions in seconds.',
        caption: '4,352 = 4,000 + 300 + 50 + 2. Compare left-most digits before moving right!',
        bullets: ['Step 1: Count total digits first', 'Step 2: Compare the highest place value', 'Step 3: Watch out for zeros holding empty places'],
        visualData: { digits: ['4,000', '+ 300', '+ 50', '+ 2'], labels: ['Thousands', 'Hundreds', 'Tens', 'Ones'], highlightIdx: 0 }
      },
      {
        tag: 'Worked Example',
        title: 'Olympiad Classic: Difference of Place Values',
        narration: 'Let us solve a classic Olympiad puzzle: find the difference between the place value and face value of 6 in 5,648.',
        caption: 'Place value of 6 = 600. Face value of 6 = 6. Difference = 600 − 6 = 594.',
        bullets: ['Digit 6 sits in the Hundreds column → 600', 'Face value of 6 → 6', 'Difference: 600 − 6 = 594'],
        visualData: { digits: ['5', '6', '4', '8'], labels: ['5,000', '600 − 6 = 594', '40', '8'], highlightIdx: 1 }
      },
      {
        tag: 'Quick Check',
        title: 'Try It Yourself!',
        narration: 'Quick check time! What is the smallest 4-digit number you can form using 3, 0, 7, and 5 once each?',
        caption: 'Remember: a 4-digit number can never start with zero!',
        quiz: {
          question: 'Smallest 4-digit number using digits 3, 0, 7, 5 once:',
          options: ['0357', '3057', '3075', '3507'],
          correctIndex: 1,
          feedback: 'Putting 0 second gives 3,057 — zero at the front would make it a 3-digit number!'
        }
      },
      {
        tag: 'Exam Tip',
        title: 'Zero-Mistake Olympiad Shortcut',
        narration: 'In Olympiad questions on greatest or smallest numbers, never start with zero, and always underline whether digits may repeat or not.',
        caption: 'Tip: Double-check words like "without repetition", "successor", and "predecessor".',
        bullets: ['Greatest N-digit number uses 9s', 'Smallest N-digit number starts with 1 followed by zeros', 'Always verify Roman numeral subtraction pairs (IV, IX, XL, XC)']
      }
    ]
  },
  operations: {
    visualType: 'operations',
    defaultImageUrl: '/lessons/math-buddy.jpg',
    keyFormula: 'Dividend = (Divisor × Quotient) + Remainder',
    scenes: [
      {
        tag: 'Concept',
        title: 'Smart Mental Computation',
        narration: 'Fast calculation in Olympiads comes from splitting numbers into friendly tens and hundreds instead of long column work.',
        caption: 'Multiply or add by breaking numbers cleanly: 25 × 12 = 25 × (10 + 2) = 250 + 50 = 300.',
        bullets: ['Group numbers making 10 or 100 first', 'Check multiplication with estimation', 'Remember: Remainder is always smaller than Divisor'],
        visualData: { left: '25 × 12', splitA: '25 × 10 = 250', splitB: '25 × 2 = 50', result: '300' }
      },
      {
        tag: 'Visual Rule',
        title: 'Inverse Operations Balance Check',
        narration: 'Whenever a word problem asks for a missing box number, use the opposite operation to walk backwards.',
        caption: 'If Box ÷ 6 = 8 with remainder 3, then Box = (6 × 8) + 3 = 51.',
        bullets: ['Addition ↔ Subtraction', 'Multiplication ↔ Division', 'Always test your answer back into the original equation'],
        visualData: { left: '? ÷ 6 = 8 (R 3)', splitA: '6 × 8 = 48', splitB: '+ Remainder 3', result: '51' }
      },
      {
        tag: 'Worked Example',
        title: 'Equal Sharing & Leftover Puzzle',
        narration: 'Suppose 47 stickers are shared equally among 5 friends. How many stickers does each friend get, and how many remain?',
        caption: '47 ÷ 5 gives Quotient 9 and Remainder 2. Check: (5 × 9) + 2 = 47.',
        bullets: ['Closest multiple of 5 below 47 is 45', '45 ÷ 5 = 9 stickers each', '47 − 45 = 2 stickers left over'],
        visualData: { left: '47 ÷ 5', splitA: '5 × 9 = 45', splitB: '47 − 45 = 2', result: '9 each, 2 left' }
      },
      {
        tag: 'Quick Check',
        title: 'Missing Number Check',
        narration: 'Test your reverse-operation skill now! If a number multiplied by 8 gives 96, what is the number?',
        caption: 'Think: Division undoes multiplication!',
        quiz: {
          question: 'Find the missing value: [ ? ] × 8 = 96',
          options: ['11', '12', '13', '14'],
          correctIndex: 1,
          feedback: 'Nice! 96 ÷ 8 = 12, and checking 12 × 8 = 96 confirms it.'
        }
      },
      {
        tag: 'Exam Tip',
        title: 'Units-Digit Verification Trick',
        narration: 'In large multiplications, look at the ones digit first. It often eliminates two or three options immediately without full multiplying!',
        caption: 'Example: 34 × 27 must end with the units digit of 4 × 7 = 28 → ends in 8.',
        bullets: ['Use ones-digit checks to spot traps quickly', 'Verify subtraction by adding result + smaller number', 'Bracket operations always come first (BODMAS)']
      }
    ]
  },
  fractions: {
    visualType: 'fractions',
    defaultImageUrl: '/lessons/math-buddy.jpg',
    keyFormula: 'Fraction = Selected Equal Parts ÷ Total Equal Parts',
    scenes: [
      {
        tag: 'Concept',
        title: 'Parts of a Whole Must Be Equal',
        narration: 'A fraction only counts when a shape or collection is divided into equal parts. Top is the numerator, bottom is the denominator.',
        caption: '3 out of 4 equal slices shaded = 3/4 (Numerator = 3, Denominator = 4).',
        bullets: ['Numerator (Top): parts chosen or shaded', 'Denominator (Bottom): total equal parts in 1 whole', 'Unequal parts cannot directly form a fraction until split equally!'],
        visualData: { numerator: 3, denominator: 4, label: '3 / 4 Shaded' }
      },
      {
        tag: 'Visual Rule',
        title: 'Equivalent & Comparing Fractions',
        narration: 'Multiply or divide both top and bottom by the same whole number to make equivalent fractions, or compare like denominators.',
        caption: '1/2 = 2/4 = 4/8 — the shaded amount stays identical even when cut into smaller slices.',
        bullets: ['Same denominator → larger numerator is bigger', 'Same numerator → smaller denominator means BIGGER slice!', 'To find fraction of a number: divide by bottom, multiply by top'],
        visualData: { numerator: 2, denominator: 4, label: '2 / 4 = 1 / 2' }
      },
      {
        tag: 'Worked Example',
        title: 'Fraction of a Collection',
        narration: 'Let us find two-fifths of 25 marbles. First divide 25 by 5 equal groups to get 5 in each group, then take 2 groups for 10.',
        caption: '2/5 of 25 → (25 ÷ 5) × 2 = 5 × 2 = 10 marbles.',
        bullets: ['Step 1: Total marbles = 25', 'Step 2: 1/5 of 25 = 25 ÷ 5 = 5', 'Step 3: 2/5 of 25 = 2 × 5 = 10'],
        visualData: { numerator: 2, denominator: 5, label: '2/5 of 25 = 10' }
      },
      {
        tag: 'Quick Check',
        title: 'Fraction Comparison Challenge',
        narration: 'Look carefully at unit fractions: which slice is larger, one-third or one-sixth of the same cake?',
        caption: 'Fewer slices means each slice is bigger!',
        quiz: {
          question: 'Which fraction has the greatest value?',
          options: ['1 / 8', '1 / 6', '1 / 3', '1 / 5'],
          correctIndex: 2,
          feedback: 'Spot on! Sharing a pizza among 3 gives larger slices (1/3) than sharing among 5, 6, or 8.'
        }
      },
      {
        tag: 'Exam Tip',
        title: 'Count Hidden Unshaded Splits!',
        narration: 'Olympiad geometry figures love shading triangles inside rectangles. Always draw dotted lines mentally so every piece has equal area first.',
        caption: 'Never count shaded regions without confirming all pieces are equal in size.',
        bullets: ['Decimals link directly: 1/2 = 0.5, 1/4 = 0.25, 3/4 = 0.75', 'Adding like fractions adds only numerators', 'Mixed fractions = Whole part + Proper fraction']
      }
    ]
  },
  money: {
    visualType: 'money',
    defaultImageUrl: '/lessons/math-buddy.jpg',
    keyFormula: 'Change Back = Amount Paid − Total Bill Cost',
    scenes: [
      {
        tag: 'Concept',
        title: 'Rupees, Paise & Bills',
        narration: 'One rupee equals 100 paise. In shopping problems, always compute the cost of multiple items before subtracting from the note paid.',
        caption: '1 Rupee = 100 Paise · Example: ₹4.50 = 4 Rupees and 50 Paise (450 paise).',
        bullets: ['₹1 = 100 paise', 'Multiply rate × quantity for each item first', 'Sum all item totals to get the final bill'],
        visualData: { billA: '₹40', billB: '₹25', paid: '₹100', change: '₹35' }
      },
      {
        tag: 'Visual Rule',
        title: 'Making Exact Change',
        narration: 'When checking change returned by a shopkeeper, count upwards from the bill total to the note value to avoid borrowing errors.',
        caption: 'Bill ₹65 out of ₹100 → +5 makes ₹70, +30 makes ₹100 → Change = ₹35!',
        bullets: ['Align decimal points vertically when adding paise', 'Use count-up strategy for quick mental subtraction', 'Check whether "each" or "altogether" is stated'],
        visualData: { billA: '₹65 Bill', billB: '+₹35 Count-up', paid: '₹100 Paid', change: '₹35' }
      },
      {
        tag: 'Worked Example',
        title: 'Multi-Item Shopping Puzzle',
        narration: 'Riya buys 3 notebooks at 20 rupees each and 2 pens at 15 rupees each. She pays with a 100 rupee note. How much change does she get?',
        caption: 'Notebooks = 3 × ₹20 = ₹60. Pens = 2 × ₹15 = ₹30. Total = ₹90. Change = ₹100 − ₹90 = ₹10.',
        bullets: ['3 × ₹20 = ₹60', '2 × ₹15 = ₹30', 'Total = ₹90 → Change = ₹100 − ₹90 = ₹10'],
        visualData: { billA: '3×₹20 = ₹60', billB: '2×₹15 = ₹30', paid: '₹100 Paid', change: '₹10 Back' }
      },
      {
        tag: 'Quick Check',
        title: 'Count the Change',
        narration: 'Try this shopping question: 4 erasers cost 6 rupees each. Out of a 50 rupee note, how much change should come back?',
        caption: 'Multiply first, then subtract from ₹50.',
        quiz: {
          question: 'Cost of 4 erasers at ₹6 each paid with ₹50. Change left =',
          options: ['₹24', '₹26', '₹34', '₹44'],
          correctIndex: 1,
          feedback: 'Great! Total bill is 4 × ₹6 = ₹24, so change left is ₹50 − ₹24 = ₹26.'
        }
      },
      {
        tag: 'Exam Tip',
        title: 'Watch Out for "How Much More"',
        narration: 'If a question says "how much more money does he need", subtract what he already has from the item price.',
        caption: 'Convert paise to rupees (÷ 100) cleanly when options are in ₹ decimals.',
        bullets: ['Double-check quantity words like "dozen" (12) or "pair" (2)', 'Match coin denominations carefully when counting piggy-bank questions']
      }
    ]
  },
  measurement: {
    visualType: 'measurement',
    defaultImageUrl: '/lessons/math-buddy.jpg',
    keyFormula: '1 km = 1000 m · 1 m = 100 cm · 1 kg = 1000 g · 1 L = 1000 mL',
    scenes: [
      {
        tag: 'Concept',
        title: 'Metric Units & Time Conversion',
        narration: 'Bigger to smaller unit always multiplies, while smaller to bigger divides. And remember clocks count in 60s, not 100s!',
        caption: 'Length (m/cm), Weight (kg/g), Capacity (L/mL) use 100s & 1000s; Time uses 60 mins = 1 hour.',
        bullets: ['1 metre = 100 cm · 1 km = 1,000 m', '1 kg = 1,000 g · 1 L = 1,000 mL', '1 hour = 60 minutes · 1 minute = 60 seconds'],
        visualData: { scaleLabel: '1 m = 100 cm', valueLabel: '2 m 45 cm = 245 cm', clockTime: '2:15 → 3:00 (45m)' }
      },
      {
        tag: 'Visual Rule',
        title: 'Measuring from a Broken Ruler & Time Jumps',
        narration: 'If an object starts at 3 cm instead of zero on a ruler, subtract the starting mark from the ending mark!',
        caption: 'Starts at 3 cm, ends at 11 cm → Actual length = 11 − 3 = 8 cm.',
        bullets: ['Length = End mark − Start mark', 'Time gap: bridge to the next whole hour first', 'Weight balance: Left pan = Right pan'],
        visualData: { scaleLabel: 'End 11 cm − Start 3 cm', valueLabel: '= 8 cm actual', clockTime: '10:40 → 11:00 → 11:25' }
      },
      {
        tag: 'Worked Example',
        title: 'Clock Elapsed Time Walkthrough',
        narration: 'A movie starts at 4:45 PM and lasts 1 hour 35 minutes. Count 1 hour to 5:45, then 15 minutes to 6:00, and 20 more minutes to 6:20 PM.',
        caption: '4:45 PM + 1 hr = 5:45 PM. + 15 min = 6:00 PM. + 20 min = 6:20 PM.',
        bullets: ['Break 35 mins into 15 mins + 20 mins', '5:45 + 15m hits exact 6:00 PM', '6:00 + 20m = 6:20 PM'],
        visualData: { scaleLabel: '4:45 PM + 1h 35m', valueLabel: '5:45 → 6:00 → 6:20 PM', clockTime: 'Total: 95 mins' }
      },
      {
        tag: 'Quick Check',
        title: 'Unit Conversion Quick Check',
        narration: 'Let us check weight conversion: how many grams make 3 kilograms and 250 grams?',
        caption: 'Multiply kg by 1,000, then add remaining grams.',
        quiz: {
          question: '3 kg 250 g equals how many grams in total?',
          options: ['325 g', '3,025 g', '3,250 g', '32,500 g'],
          correctIndex: 2,
          feedback: 'Correct! 3 × 1,000 g = 3,000 g, plus 250 g = 3,250 g.'
        }
      },
      {
        tag: 'Exam Tip',
        title: 'Convert All Quantities to One Unit First',
        narration: 'Never add metres directly to centimetres or kilograms to grams without converting to the same smallest unit first.',
        caption: 'In thermometer questions, count small divisions carefully between major ticks!',
        bullets: ['Check AM vs PM carefully around 12 noon and 12 midnight', '1 week = 7 days · Leap year February = 29 days']
      }
    ]
  },
  geometry: {
    visualType: 'geometry',
    defaultImageUrl: '/lessons/math-buddy.jpg',
    keyFormula: 'Perimeter = Sum of all outer sides · Area (Rectangle) = Length × Breadth',
    scenes: [
      {
        tag: 'Concept',
        title: 'Shapes, Angles, Perimeter & Area',
        narration: 'Perimeter measures the boundary walk all around a shape, while area measures how much flat surface sits inside it.',
        caption: 'Angles compare to 90°: Acute (< 90°), Right (= 90°), Obtuse (> 90°).',
        bullets: ['Perimeter of Square = 4 × Side', 'Perimeter of Rectangle = 2 × (L + B)', 'Symmetry fold divides a figure into two exact mirror halves'],
        visualData: { l: 8, b: 5, shape: 'rectangle', label: 'P = 2(8+5) = 26 cm · A = 40 sq cm' }
      },
      {
        tag: 'Visual Rule',
        title: 'Inside vs Boundary & Angle Clues',
        narration: 'Imagine walking along the fence for perimeter, and painting the floor for area. Also look for the square corner symbol indicating 90 degrees.',
        caption: 'Fencing a garden uses Perimeter; tiling a floor uses Area!',
        bullets: ['Fencing / border / ribbon = Perimeter (cm, m)', 'Tiling / carpet / grass = Area (sq cm, sq m)', 'Circle halves = Infinite symmetry lines; Rectangle = 2'],
        visualData: { l: 6, b: 6, shape: 'square', label: 'Square Side 6 → P = 24, A = 36' }
      },
      {
        tag: 'Worked Example',
        title: 'Stepped Figure Perimeter Trick',
        narration: 'For staircase-shaped rectangles, push outward edges flat in your mind—the perimeter matches the enclosing full rectangle!',
        caption: 'Pushing all horizontal steps out & vertical steps up matches 2 × (Length + Width).',
        bullets: ['Outer width = 10 cm, Outer height = 6 cm', 'Sum of all steps equals complete rectangle edges', 'Perimeter = 2 × (10 + 6) = 32 cm'],
        visualData: { l: 10, b: 6, shape: 'rectangle', label: 'Enclosing Rectangle: 2×(10+6) = 32 cm' }
      },
      {
        tag: 'Quick Check',
        title: 'Geometry Check',
        narration: 'A square park has a side of 7 metres. What is its perimeter around the boundary?',
        caption: 'Add all 4 equal sides of the square!',
        quiz: {
          question: 'Perimeter of a square park with side 7 m:',
          options: ['14 m', '21 m', '28 m', '49 sq m'],
          correctIndex: 2,
          feedback: 'Well done! A square has 4 equal sides: 4 × 7 m = 28 m (49 sq m is area!).'
        }
      },
      {
        tag: 'Exam Tip',
        title: 'Check Units: Linear vs Square',
        narration: 'Notice whether the question asks for length around (cm/m) or surface inside (square units). And count hidden overlapping corners carefully!',
        caption: 'Triangle interior angles always sum to 180°.',
        bullets: ['Right angle = 90° · Straight angle = 180°', 'Regular polygon has equal sides AND equal angles']
      }
    ]
  },
  data: {
    visualType: 'data',
    defaultImageUrl: '/lessons/math-buddy.jpg',
    keyFormula: 'Total = Sum of (Symbols × Key Value)',
    scenes: [
      {
        tag: 'Concept',
        title: 'Reading Pictographs & Bar Charts',
        narration: 'Always check the Key or Scale before counting icons in a pictograph! One star icon often stands for 5, 10, or more items.',
        caption: 'If 1 ★ = 4 books, then 3 ★s mean 3 × 4 = 12 books, not 3!',
        bullets: ['Step 1: Read the Key / Vertical Scale first', 'Step 2: Multiply symbol counts by the key value', 'Half symbol = half of the key value'],
        visualData: { bars: [{ label: 'Mon', val: 12 }, { label: 'Tue', val: 20 }, { label: 'Wed', val: 16 }, { label: 'Thu', val: 24 }], key: 'Scale: 1 step = 4 units' }
      },
      {
        tag: 'Visual Rule',
        title: 'Tally Marks Count in Bundles of 5',
        narration: 'Four vertical lines crossed by a diagonal slash always equals 5. Count bundles by 5s first, then add leftover single strokes.',
        caption: '||||/ + ||||/ + ||| = 5 + 5 + 3 = 13.',
        bullets: ['Each crossed bundle = 5 items', 'Find "most vs least" difference by subtracting bar heights', 'Check "altogether" by adding every category'],
        visualData: { bars: [{ label: 'Math', val: 25 }, { label: 'Sci', val: 18 }, { label: 'Eng', val: 22 }, { label: 'Art', val: 15 }], key: 'Diff Highest − Lowest = 25 − 15 = 10' }
      },
      {
        tag: 'Worked Example',
        title: 'Pictograph Difference Puzzle',
        narration: 'Class A planted 5 tree icons and Class B planted 3 tree icons, where each icon stands for 6 trees. How many more trees did Class A plant?',
        caption: 'Shortcut: Difference in icons = 5 − 3 = 2 icons → 2 × 6 = 12 more trees!',
        bullets: ['Class A: 5 × 6 = 30 trees', 'Class B: 3 × 6 = 18 trees', 'Shortcut: (5 − 3) × 6 = 12 more trees'],
        visualData: { bars: [{ label: 'Class A', val: 30 }, { label: 'Class B', val: 18 }, { label: 'Diff', val: 12 }], key: '1 Icon = 6 Trees' }
      },
      {
        tag: 'Quick Check',
        title: 'Read the Scale!',
        narration: 'If one smiley icon represents 5 students, how many smiley icons are needed to show 35 students?',
        caption: 'Divide total students by the value of 1 icon!',
        quiz: {
          question: 'If 1 ☺ = 5 students, how many ☺ icons show 35 students?',
          options: ['5', '6', '7', '8'],
          correctIndex: 2,
          feedback: 'Awesome! 35 ÷ 5 = 7 smiley icons.'
        }
      },
      {
        tag: 'Exam Tip',
        title: 'Use Graph Gridlines Carefully',
        narration: 'Trace horizontally across to the vertical axis with your finger or pencil tip so you never misread halfway marks between gridlines.',
        caption: 'Halfway between 20 and 30 is 25!',
        bullets: ['Verify question asks for "how many more" vs "total"', 'Watch out for "except" or "combined" conditions']
      }
    ]
  },
  logical: {
    visualType: 'logic',
    defaultImageUrl: '/lessons/math-buddy.jpg',
    keyFormula: 'Check Differences (+, −, ×) and Position Rules Step-by-Step',
    scenes: [
      {
        tag: 'Concept',
        title: 'Spotting Hidden Patterns & Rules',
        narration: 'Logical reasoning puzzles follow a clear rule across numbers, letters, mirrors, or seating order. Test your rule on every given step!',
        caption: 'Find the step gap: 2 → 5 → 9 → 14 → ? (Gaps are +3, +4, +5, so next is +6 = 20).',
        bullets: ['Write differences between neighboring terms', 'Look for alternating (skip-one) patterns too', 'Check clockwise vs anti-clockwise rotations in figures'],
        visualData: { seq: ['2', '5', '9', '14', '? (20)'], rule: 'Step gaps: +3, +4, +5, +6' }
      },
      {
        tag: 'Visual Rule',
        title: 'Coding, Ranking & Mirror Rules',
        narration: 'In ranking questions, remember the person is counted from both ends—so add left plus right position and subtract 1!',
        caption: 'Rank 5th from left AND 8th from right → Total children = 5 + 8 − 1 = 12.',
        bullets: ['Total = Left + Right − 1 (avoid counting yourself twice!)', 'Mirror flips Left ↔ Right; Water flips Top ↔ Bottom', 'Coding often shifts letters (+1, +2) or assigns fixed digits'],
        visualData: { seq: ['5th Left', '+', '8th Right', '− 1', '= 12 Total'], rule: 'Subtract 1 to avoid double counting!' }
      },
      {
        tag: 'Worked Example',
        title: 'Alphabet & Pattern Solving',
        narration: 'Let us find the next pair: A1, C3, E5, G7, what comes next? Letters skip one each time: A, C, E, G, I. Numbers match positions 1, 3, 5, 7, 9!',
        caption: 'A(1) → C(3) → E(5) → G(7) → Next is I9.',
        bullets: ['Letters advance +2: A → C → E → G → I', 'Numbers are odd sequence: 1, 3, 5, 7, 9', 'Combine: I9'],
        visualData: { seq: ['A1', 'C3', 'E5', 'G7', 'I9'], rule: 'Letter +2, Odd numbers +2' }
      },
      {
        tag: 'Quick Check',
        title: 'Logical Reasoning Puzzle',
        narration: 'Solve this sequence: 3, 6, 12, 24, what comes next?',
        caption: 'Look at how each number grows into the next!',
        quiz: {
          question: 'Complete the pattern: 3, 6, 12, 24, [ ? ]',
          options: ['30', '36', '48', '42'],
          correctIndex: 2,
          feedback: 'Spot on! Each number doubles (× 2): 24 × 2 = 48.'
        }
      },
      {
        tag: 'Exam Tip',
        title: 'Sketch Diagrams in Margin',
        narration: 'For direction puzzles (North, East, South, West) or family trees, draw quick stick arrows instead of solving purely in your head.',
        caption: 'Never guess odd-one-out on the first property—verify all 4 choices share or break the same rule.',
        imageUrl: '/lessons/math-buddy.jpg',
        bullets: ['Draw NESW compass quickly for turn problems', 'Count individual small shapes + combined big shapes in counting-triangle questions']
      }
    ]
  },
  science_living: {
    visualType: 'science',
    defaultImageUrl: '/lessons/science-nature.jpg',
    keyFormula: 'Living Things Grow, Breathe, Need Food, Feel & Reproduce',
    scenes: [
      {
        tag: 'Concept',
        title: 'Living vs Non-Living Things',
        narration: 'All living things grow, breathe air, need food and water, respond to changes around them, and produce young ones of their own kind.',
        caption: 'Plants and animals are living; rocks, water, and toys are non-living.',
        imageUrl: '/lessons/science-nature.jpg',
        bullets: ['Living things need food, air, and water to survive', 'Plants make their own food; animals depend on plants or other animals', 'Non-living things never grow or breathe on their own']
      },
      {
        tag: 'Visual Rule',
        title: 'Natural vs Man-Made Non-Living Things',
        narration: 'Non-living things can be natural like mountains, rivers, and sunlight, or man-made like bicycles, pencils, and computers.',
        caption: 'A wooden chair is non-living now even though it was made from a tree!',
        bullets: ['Natural non-living: Sun, soil, clouds, rocks', 'Man-made non-living: Books, cars, glass, toys', 'Seeds can stay dormant and grow once planted in moist soil']
      },
      {
        tag: 'Worked Example',
        title: 'Touch-Me-Not Plant & Breathing Clue',
        narration: 'Plants do not walk from place to place, yet a Mimosa leaf folds when touched and a sunflower turns toward sunlight — proving movement in plants!',
        caption: 'Earthworms breathe through moist skin; fish use gills; humans use lungs.',
        imageUrl: '/lessons/science-nature.jpg',
        bullets: ['Fish → Gills · Insects → Spiracles (air holes)', 'Leaves → Stomata (tiny pores underneath)', 'Green plants respond to light (phototropism)']
      },
      {
        tag: 'Quick Check',
        title: 'Science Spot Check',
        narration: 'Which tiny pores help green leaves take in air during photosynthesis and breathing?',
        caption: 'Look under a leaf to find these microscopic openings!',
        quiz: {
          question: 'Which part helps leaves exchange air with the surroundings?',
          options: ['Roots', 'Stomata', 'Petals', 'Thorns'],
          correctIndex: 1,
          feedback: 'Great job! Stomata are tiny pores on leaves that let gases move in and out.'
        }
      },
      {
        tag: 'Exam Tip',
        title: 'Watch Out for Movement Traps',
        narration: 'A cloud moves across the sky and a car drives on the road, yet neither is alive because they cannot breathe, eat, or grow on their own.',
        caption: 'Olympiad Tip: Always check ALL living characteristics, not movement alone!',
        imageUrl: '/lessons/science-nature.jpg',
        bullets: ['Movement alone does not prove life (rivers, cars move too)', 'Always match animals with their exact breathing organs']
      }
    ]
  },
  science_plants: {
    visualType: 'science',
    defaultImageUrl: '/lessons/science-nature.jpg',
    keyFormula: 'Photosynthesis: Sunlight + Water + CO₂ → Food (Sugar) + Oxygen',
    scenes: [
      {
        tag: 'Concept',
        title: 'Parts of a Plant & Their Jobs',
        narration: 'Roots anchor the plant and drink water with minerals. The stem carries water upward like an elevator, while green leaves cook food using sunlight!',
        caption: 'Green leaves are called the food factory (kitchen) of a plant.',
        imageUrl: '/lessons/science-nature.jpg',
        bullets: ['Roots: Absorb water & minerals, hold soil tight', 'Stem: Supports branches and transports food/water', 'Leaves: Contain green chlorophyll to make food']
      },
      {
        tag: 'Visual Rule',
        title: 'How Food Chains Connect Living Worlds',
        narration: 'Every food chain begins with the Sun giving energy to green plants, which are producers. Herbivores eat plants, and carnivores eat animals.',
        caption: 'Sun → Grass (Producer) → Deer (Herbivore) → Lion (Carnivore).',
        bullets: ['Producers: Green plants that make their own food', 'Herbivores: Plant-eaters (cow, rabbit, deer)', 'Carnivores & Omnivores: Meat-eaters and both-eaters']
      },
      {
        tag: 'Worked Example',
        title: 'Plant Adaptations in Different Homes',
        narration: 'Cactus plants grow spines instead of broad leaves so they lose very little water in deserts, while lotus leaves have waxy coats to float calmly on ponds.',
        caption: 'Desert plants store water in thick green stems; mountain pines have cone shapes so snow slides off.',
        imageUrl: '/lessons/science-nature.jpg',
        bullets: ['Cactus spines save water in hot deserts', 'Lotus spongy stems help aquatic plants float', 'Mangrove breathing roots stick above muddy marsh water']
      },
      {
        tag: 'Quick Check',
        title: 'Photosynthesis Puzzle',
        narration: 'During photosynthesis in bright sunlight, which gas do green plants release into the air for animals and humans to breathe?',
        caption: 'Think about the clean gas plants give back!',
        quiz: {
          question: 'Green plants take in carbon dioxide and release:',
          options: ['Nitrogen', 'Oxygen', 'Smoke', 'Argon'],
          correctIndex: 1,
          feedback: 'Awesome! Plants release fresh Oxygen during photosynthesis.'
        }
      },
      {
        tag: 'Exam Tip',
        title: 'Seed Dispersal Matchings',
        narration: 'Remember how seeds travel: light hairy seeds like dandelion fly with wind, coconuts float on water, and hooked burrs stick to animal fur.',
        caption: 'Wind = Dandelion/Maple · Water = Coconut/Lotus · Explosion = Pea pods.',
        imageUrl: '/lessons/science-nature.jpg',
        bullets: ['Plants release CO₂ too at night when photosynthesis stops', 'Non-green mushrooms (fungi) absorb food from dead matter instead of photosynthesis']
      }
    ]
  },
  science_body: {
    visualType: 'science',
    defaultImageUrl: '/lessons/science-nature.jpg',
    keyFormula: 'Balanced Diet = Carbohydrates + Proteins + Fats + Vitamins + Minerals + Water',
    scenes: [
      {
        tag: 'Concept',
        title: 'Our Body Systems Working Together',
        narration: 'Your heart pumps blood around the body, lungs bring fresh oxygen in, stomach digests food into energy, and the brain controls every thought and action.',
        caption: 'Organs team up in organ systems: Digestive, Respiratory, Circulatory, Skeletal & Nervous.',
        imageUrl: '/lessons/science-nature.jpg',
        bullets: ['Skeletal System: 206 bones protect soft organs like brain & heart', 'Digestive System: Mouth → Food pipe → Stomach → Intestines', 'Respiratory System: Nose → Windpipe → Lungs']
      },
      {
        tag: 'Visual Rule',
        title: 'Nutrients & Deficiency Clues',
        narration: 'Carbohydrates give quick energy, proteins build muscles and repair tissues, while vitamins and minerals protect us from falling sick.',
        caption: 'Proteins = Body-building food · Carbohydrates = Energy-giving · Vitamins = Protective.',
        bullets: ['Vitamin A → Good eyesight · Vitamin C → Healthy gums', 'Vitamin D + Calcium → Strong bones and teeth', 'Iron → Builds healthy red blood cells']
      },
      {
        tag: 'Worked Example',
        title: 'Teeth Types & Care Puzzle',
        narration: 'Humans have four kinds of teeth: sharp incisors to bite, pointed canines to tear, and flat premolars and molars to grind food smoothly.',
        caption: 'Incisors (8) bite · Canines (4) tear · Premolars (8) & Molars (12) crush & grind.',
        imageUrl: '/lessons/science-nature.jpg',
        bullets: ['Milk teeth count = 20 · Adult permanent teeth = 32', 'Brushing twice daily stops acid bacteria from forming cavities', 'Roughage (fiber) helps smooth digestion']
      },
      {
        tag: 'Quick Check',
        title: 'Healthy Nutrient Check',
        narration: 'Which nutrient group is known as body-building food because it helps children grow taller and repair muscles?',
        caption: 'Found richly in milk, pulses (dal), eggs, and paneer!',
        quiz: {
          question: 'Which nutrient is mainly called body-building food?',
          options: ['Carbohydrates', 'Proteins', 'Roughage', 'Sugar'],
          correctIndex: 1,
          feedback: 'Spot on! Proteins build muscles, skin, and new cells as you grow.'
        }
      },
      {
        tag: 'Exam Tip',
        title: 'Microbes Can Be Helpful Too!',
        narration: 'Not all microbes cause disease: helpful bacteria turn milk into curd and yeast helps fluffy bread dough rise!',
        caption: 'Match communicable diseases carefully: Malaria spreads via female Anopheles mosquito.',
        imageUrl: '/lessons/science-nature.jpg',
        bullets: ['Good bacteria make curd; yeast bakes soft bread', 'Wash hands before meals to prevent germ spread']
      }
    ]
  },
  science_space: {
    visualType: 'science',
    defaultImageUrl: '/lessons/science-space.jpg',
    keyFormula: 'Work = Force × Distance · 8 Planets Orbit the Sun Counter-Clockwise',
    scenes: [
      {
        tag: 'Concept',
        title: 'Matter, Force, Work & Simple Machines',
        narration: 'Everything around us with mass and space is matter in solid, liquid, or gas form. A push or pull is force, and work happens only when an object actually moves!',
        caption: 'Solid = Fixed shape & volume · Liquid = Flows, fixed volume · Gas = Fills entire container.',
        imageUrl: '/lessons/science-space.jpg',
        bullets: ['Friction slows moving objects and keeps shoes from slipping', 'Gravity pulls objects toward Earth’s center', 'Simple machines: Lever, Pulley, Inclined Plane, Wheel & Axle, Wedge, Screw']
      },
      {
        tag: 'Visual Rule',
        title: 'Solar System & Earth’s Twin Motions',
        narration: 'Earth spins on its tilted axis once every 24 hours causing day and night, and revolves around the Sun in 365 and a quarter days causing seasons!',
        caption: 'Rotation (24 hrs) = Day & Night · Revolution (365¼ days) = Seasons.',
        bullets: ['Order from Sun: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune', 'Venus is the hottest planet; Jupiter is the largest', 'Moon takes ~27.3 days to orbit Earth (causes Moon phases)']
      },
      {
        tag: 'Worked Example',
        title: 'Water Cycle & Weather Changes',
        narration: 'Heat from the Sun evaporates pond water into invisible vapour. High in cool sky air it condenses into tiny cloud droplets and falls back as rain!',
        caption: 'Evaporation (Liquid → Gas) → Condensation (Gas → Cloud droplets) → Precipitation (Rain).',
        imageUrl: '/lessons/science-space.jpg',
        bullets: ['Melting = Solid → Liquid · Freezing = Liquid → Solid', 'Condensation makes cold water bottle droplets outside', 'Simple pendulum & lever save effort in daily life']
      },
      {
        tag: 'Quick Check',
        title: 'Space & Motion Quiz',
        narration: 'What causes day and night to happen cleanly every 24 hours on Earth?',
        caption: 'Does the Earth spin on its axis or travel around the Sun in 24 hours?',
        quiz: {
          question: 'Day and night on Earth are caused by:',
          options: ['Earth revolving around the Sun', 'Earth rotating on its axis', 'The Moon blocking sunlight', 'Clouds moving in the sky'],
          correctIndex: 1,
          feedback: 'Brilliant! Earth spins (rotates) once on its axis every 24 hours to give day and night.'
        }
      },
      {
        tag: 'Exam Tip',
        title: 'Check States of Matter & Energy Forms',
        narration: 'In Olympiad questions, pressing against a heavy unmoving wall uses effort, yet scientifically zero mechanical work is done because distance moved is zero.',
        caption: 'Remember: Sun is a star (makes its own light); Moon shines by reflecting sunlight.',
        imageUrl: '/lessons/science-space.jpg',
        bullets: ['Renewable energy: Solar, Wind, Hydro · Non-renewable: Coal, Petroleum', 'Shadows grow longest at morning/evening and shortest at noon']
      }
    ]
  },
  english_grammar: {
    visualType: 'english',
    defaultImageUrl: '/lessons/english-grammar.jpg',
    keyFormula: 'Noun = Naming Word · Pronoun Replaces Noun · Adjective Describes Noun',
    scenes: [
      {
        tag: 'Concept',
        title: 'Nouns, Pronouns & Describing Adjectives',
        narration: 'A noun names a person, place, animal, or thing. Instead of repeating the same noun, pronouns like he, she, they, or it step in smoothly!',
        caption: 'Example: "The clever owl read a bright book." (clever & bright = adjectives; owl & book = nouns).',
        imageUrl: '/lessons/english-grammar.jpg',
        bullets: ['Proper Nouns always start with Capital letters (India, Friday, Maya)', 'Collective Nouns name groups (a flock of birds, a bunch of keys)', 'Adjectives describe quality, size, colour, or number']
      },
      {
        tag: 'Visual Rule',
        title: 'Articles (A, An, The) & Singular/Plural Clues',
        narration: 'Use A or An strictly by the starting sound, never just the spelling! An hour starts with a vowel sound, while a university starts with a Y sound.',
        caption: 'Vowel sound (a, e, i, o, u sound) → "an" (an umbrella, an honest boy). Consonant sound → "a" (a uniform).',
        bullets: ['Use "an" before silent-h words like an hour, an honest girl', 'Use "the" for specific/unique nouns (the Sun, the Taj Mahal)', 'Watch irregular plurals: child → children, mouse → mice, tooth → teeth']
      },
      {
        tag: 'Worked Example',
        title: 'Spot the Exact Part of Speech',
        narration: 'In the sentence "She quickly shared three sweet mangoes", She is a pronoun, quickly tells how (adverb), three and sweet describe mangoes (adjectives)!',
        caption: 'Nouns: mangoes · Pronoun: She · Verb: shared · Adjectives: three, sweet.',
        imageUrl: '/lessons/english-grammar.jpg',
        bullets: ['Ask "Who or What?" to find Nouns/Pronouns', 'Ask "What kind? How many?" to spot Adjectives', 'Possessive pronouns (mine, hers, ours, its) never take an apostrophe!']
      },
      {
        tag: 'Quick Check',
        title: 'Grammar Detective Check',
        narration: 'Choose the right article carefully using sound rules: "Asha waited for half ___ hour near the gate."',
        caption: 'Say the word "hour" aloud — notice the silent h!',
        quiz: {
          question: 'Fill in the blank: Asha waited for ___ hour near the school gate.',
          options: ['a', 'an', 'few', 'many'],
          correctIndex: 1,
          feedback: 'Well done! "Hour" begins with a silent h and starts with an "ow" vowel sound → "an hour".'
        }
      },
      {
        tag: 'Exam Tip',
        title: 'Watch "Its" vs "It’s" & Collective Verbs',
        narration: 'Remember "it’s" always means "it is", whereas "its" shows belonging. Also collective nouns acting as one group usually take a singular verb.',
        caption: 'Tip: "A bouquet of roses looks fresh" (bouquet is singular → looks).',
        imageUrl: '/lessons/english-grammar.jpg',
        bullets: ['Read the whole sentence before picking a pronoun or article', 'Check comparative (-er / more) vs superlative (-est / most) clues like "than" or "the"']
      }
    ]
  },
  english_verbs: {
    visualType: 'english',
    defaultImageUrl: '/lessons/english-grammar.jpg',
    keyFormula: 'Singular Subject + Verb-s/es (He plays) · Plural Subject + Base Verb (They play)',
    scenes: [
      {
        tag: 'Concept',
        title: 'Action Verbs, Tenses & Subject-Verb Match',
        narration: 'Verbs show action or state of being. Present, past, and future tenses tell when the action happens, and the subject and verb must always agree in number.',
        caption: 'He/She/Rohan writes cleanly · I/You/We/They write cleanly.',
        imageUrl: '/lessons/english-grammar.jpg',
        bullets: ['Past tense adds -ed (walked) or irregular change (go → went, write → wrote)', 'Future tense uses will / shall + base verb', '"Each", "Everyone", and "Neither" always take singular verbs!']
      },
      {
        tag: 'Visual Rule',
        title: 'Adverbs & Prepositions Connect Ideas',
        narration: 'Adverbs tell how, when, or where an action happens — often ending in -ly like softly. Prepositions show position or time like in, on, at, under, between.',
        caption: 'Preposition Clues: "at" for exact clock time (at 5 PM), "on" for days (on Monday), "in" for months/years.',
        bullets: ['"Between" is for 2 items; "Among" is for 3 or more', '"Since" marks a starting point (since 2022); "For" marks duration (for 2 hours)', 'Not all -ly words are adverbs: friendly is an adjective!']
      },
      {
        tag: 'Worked Example',
        title: 'Conjunction & Tense Fixing',
        narration: 'Notice how joining words shape meaning: "She ran fast because she was late" vs "Although it rained, they played cheerfully."',
        caption: 'Time clue "yesterday" always locks the sentence into Simple Past tense!',
        imageUrl: '/lessons/english-grammar.jpg',
        bullets: ['"Did" is always followed by base V1 form ("Did she go?", never "went")', 'Match "neither...nor" and "either...or" verb with the nearer subject']
      },
      {
        tag: 'Quick Check',
        title: 'Subject-Verb Challenge',
        narration: 'Check agreement closely: "Neither Ritu nor her friends ___ coming to the fair today."',
        caption: 'With "neither...nor", match the verb to the closer noun ("her friends")!',
        quiz: {
          question: 'Choose the right verb: Neither Ritu nor her friends ___ at the park.',
          options: ['is', 'was', 'are', 'has'],
          correctIndex: 2,
          feedback: 'Nice! The closer subject "her friends" is plural, so "are" fits cleanly.'
        }
      },
      {
        tag: 'Exam Tip',
        title: 'Read Time Markers First',
        narration: 'Words like yesterday, tomorrow, every morning, already, or right now instantly reveal which tense the Olympiad question expects.',
        caption: 'Every morning → Simple Present · Right now → Continuous (-ing).',
        imageUrl: '/lessons/english-grammar.jpg',
        bullets: ['Question tags flip polarity: "She is ready, isn’t she?"', 'Never use double negatives like "didn’t do nothing"']
      }
    ]
  },
  english_vocab: {
    visualType: 'english',
    defaultImageUrl: '/lessons/english-grammar.jpg',
    keyFormula: 'Context Clues Around a Word Unlock Synonyms, Antonyms & Idioms',
    scenes: [
      {
        tag: 'Concept',
        title: 'Synonyms, Antonyms & Idioms',
        narration: 'Synonyms have similar meanings like happy and cheerful, while antonyms have opposite meanings like brave and timid. Idioms express playful figurative ideas!',
        caption: 'Example: "A piece of cake" means very easy, not a real bakery slice!',
        imageUrl: '/lessons/english-grammar.jpg',
        bullets: ['Prefixes like un-, dis-, im- often flip a word to its opposite', 'Homophones sound alike but mean different things (there / their, pair / pear)', 'Cloze passages: read the full paragraph before filling blanks']
      },
      {
        tag: 'Visual Rule',
        title: 'Reading Comprehension Detective Steps',
        narration: 'Read the questions briefly first, then scan the passage for keywords. Inference questions ask what the writer hints, even without exact words.',
        caption: 'Base answers strictly on passage facts — never guess from outside assumptions!',
        bullets: ['Skim paragraphs for Who, Where, Why & Sequence', 'Match title choices to the main idea of ALL paragraphs', 'Replace unfamiliar words using positive/negative sentence clues']
      },
      {
        tag: 'Worked Example',
        title: 'Spoken & Written Politeness',
        narration: 'In dialogue completion questions, match tone and tense! If someone says "Thank you for lending your pen", a natural reply is "You’re most welcome!"',
        caption: 'Match formal vs friendly situations carefully in Spoken & Written Expression.',
        imageUrl: '/lessons/english-grammar.jpg',
        bullets: ['Polite requests use "Could you please..." or "May I..."', 'Verify punctuation: quotation marks wrap spoken words directly']
      },
      {
        tag: 'Quick Check',
        title: 'Idiom Meaning Check',
        narration: 'What does the popular idiom "Once in a blue moon" mean when someone uses it in a story?',
        caption: 'Imagine how rarely you see a blue moon!',
        quiz: {
          question: 'The idiom "once in a blue moon" means:',
          options: ['Every single night', 'Very rarely', 'Under moonlight', 'With great anger'],
          correctIndex: 1,
          feedback: 'Spot on! "Once in a blue moon" means something happens very rarely.'
        }
      },
      {
        tag: 'Exam Tip',
        title: 'Check Word Spelling & Odd-One-Out',
        narration: 'Look closely at silent letters like knight, island, and honest in spelling MCQs, and read every option slowly before marking your final choice.',
        caption: 'Eliminate clearly wrong options first to narrow down vocabulary questions.',
        imageUrl: '/lessons/english-grammar.jpg',
        bullets: ['Watch confusing pairs: quiet vs quite, stationary vs stationery', 'Check whether the question asks for Synonym (SAME) or Antonym (OPPOSITE)!']
      }
    ]
  }
};

function matchLessonKey(chapterTitle = '', subjectTitle = '') {
  const s = `${subjectTitle} ${chapterTitle}`.toLowerCase();
  if (s.includes('english') || s.includes('noun') || s.includes('pronoun') || s.includes('adjective')) {
    if (s.includes('verb') || s.includes('tense') || s.includes('agreement') || s.includes('preposition') || s.includes('conjunction')) return 'english_verbs';
    if (s.includes('synonym') || s.includes('antonym') || s.includes('idiom') || s.includes('comprehension') || s.includes('vocab') || s.includes('spoken')) return 'english_vocab';
    if (s.includes('noun') || s.includes('pronoun') || s.includes('grammar') || s.includes('article') || s.includes('english')) return 'english_grammar';
  }
  if (s.includes('science') || s.includes('living') || s.includes('plant') || s.includes('animal') || s.includes('human') || s.includes('body') || s.includes('health') || s.includes('matter') || s.includes('force') || s.includes('energy') || s.includes('earth') || s.includes('universe') || s.includes('solar') || s.includes('weather')) {
    if (s.includes('living')) return 'science_living';
    if (s.includes('plant') || s.includes('food chain') || s.includes('adaptation')) return 'science_plants';
    if (s.includes('human') || s.includes('body') || s.includes('health') || s.includes('digestion') || s.includes('teeth')) return 'science_body';
    if (s.includes('matter') || s.includes('force') || s.includes('energy') || s.includes('earth') || s.includes('solar') || s.includes('weather') || s.includes('universe') || s.includes('light')) return 'science_space';
    return 'science_living';
  }
  if (s.includes('fraction') || s.includes('decimal') || s.includes('ratio')) return 'fractions';
  if (s.includes('money') || s.includes('coin') || s.includes('bill')) return 'money';
  if (s.includes('length') || s.includes('weight') || s.includes('capacity') || s.includes('measure') || s.includes('time') || s.includes('temperature')) return 'measurement';
  if (s.includes('geometry') || s.includes('angle') || s.includes('perimeter') || s.includes('area') || s.includes('symmetry') || s.includes('shape') || s.includes('triangle')) return 'geometry';
  if (s.includes('data') || s.includes('graph') || s.includes('stat')) return 'data';
  if (s.includes('logic') || s.includes('reason') || s.includes('pattern')) return 'logical';
  if (s.includes('operation') || s.includes('add') || s.includes('sub') || s.includes('multi') || s.includes('div') || s.includes('factor') || s.includes('algebra') || s.includes('equation')) return 'operations';
  return 'numbers';
}

export function normalizeSubjectId(subject = '') {
  const s = String(subject || '').toLowerCase();
  if (s.includes('sci')) return 'science';
  if (s.includes('eng')) return 'english';
  return 'maths';
}

export function buildChapterLesson({ classNumber = 5, subject = 'Mathematics', chapter = 'Number Sense', customLessons = [] }) {
  const clsNum = Number(classNumber) || 5;
  const subjId = normalizeSubjectId(subject);
  const chLower = String(chapter || '').trim().toLowerCase();
  const custom = Array.isArray(customLessons)
    ? customLessons.find(l => (
      Number(l.classNumber) === clsNum &&
      normalizeSubjectId(l.subject) === subjId &&
      String(l.chapter || '').trim().toLowerCase() === chLower
    ))
    : null;

  if (custom && Array.isArray(custom.scenes) && custom.scenes.length > 0) {
    return {
      title: custom.chapter || chapter,
      subtitle: `Class ${clsNum} · ${subject} · Interactive Animated Lesson`,
      visualType: custom.visualType || (subjId === 'science' ? 'science' : subjId === 'english' ? 'english' : 'formula'),
      keyFormula: custom.keyFormula || `${custom.chapter || chapter} — Key Olympiad Takeaway`,
      scenes: custom.scenes,
      isCustom: true
    };
  }

  const key = matchLessonKey(chapter, subject);
  const template = CORE_LESSONS[key] || CORE_LESSONS.numbers;
  const bandLabel = clsNum <= 4 ? 'Foundation' : clsNum <= 8 ? 'Olympiad Core' : 'Advanced Rank';
  return {
    title: chapter,
    subtitle: `Class ${clsNum} · ${subject} · ${bandLabel} Interactive Lesson`,
    visualType: template.visualType,
    keyFormula: template.keyFormula,
    scenes: template.scenes.map(sc => ({
      ...sc,
      imageUrl: sc.imageUrl || (sc.visualData || sc.quiz ? '' : template.defaultImageUrl || '')
    }))
  };
}

export function getChaptersForSelection(classNumber = 5, subjectId = 'maths', customLessons = []) {
  const c = Number(classNumber) || 5;
  let baseList = [];
  if (subjectId === 'science') {
    if (c <= 4) {
      baseList = [
        { name: 'Living & Non-Living Things', duration: '4 min' },
        { name: 'Plants & Animals Around Us', duration: '5 min' },
        { name: 'Human Body, Food & Health', duration: '5 min' },
        { name: 'Air, Water, Weather & Matter', duration: '4 min' },
        { name: 'Earth, Sun & Our Sky', duration: '4 min' },
        { name: 'Logical Reasoning for Science', duration: '4 min' }
      ];
    } else if (c <= 8) {
      baseList = [
        { name: 'Plant Nutrition & Adaptations', duration: '5 min' },
        { name: 'Human Organ Systems & Nutrition', duration: '5 min' },
        { name: 'Matter, Force, Work & Energy', duration: '5 min' },
        { name: 'Light, Electricity & Our Universe', duration: '5 min' },
        { name: 'Living World & Conservation', duration: '4 min' },
        { name: 'Logical Reasoning for Science', duration: '4 min' }
      ];
    } else {
      baseList = [
        { name: 'Cell Biology & Living Systems', duration: '5 min' },
        { name: 'Human Physiology & Genetics Basics', duration: '5 min' },
        { name: 'Force, Motion, Energy & Optics', duration: '5 min' },
        { name: 'Matter, Chemical Reactions & Universe', duration: '5 min' },
        { name: 'Logical Reasoning & Achievers HOTS', duration: '4 min' }
      ];
    }
  } else if (subjectId === 'english') {
    if (c <= 4) {
      baseList = [
        { name: 'Nouns, Pronouns & Describing Words', duration: '4 min' },
        { name: 'Action Verbs, Tenses & Prepositions', duration: '5 min' },
        { name: 'Articles (A, An, The) & Singular/Plural', duration: '4 min' },
        { name: 'Synonyms, Antonyms & Picture Clues', duration: '4 min' },
        { name: 'Everyday Spoken & Written Expression', duration: '4 min' }
      ];
    } else {
      baseList = [
        { name: 'Nouns, Pronouns & Modifiers Mastery', duration: '5 min' },
        { name: 'Verbs, Tenses & Subject-Verb Agreement', duration: '5 min' },
        { name: 'Synonyms, Antonyms & Idioms', duration: '4 min' },
        { name: 'Reading Comprehension Inference', duration: '5 min' },
        { name: 'Spoken & Written Expression', duration: '4 min' }
      ];
    }
  } else {
    const byClass = {
      1: ['Numbers up to 100', 'Addition & Subtraction', 'Measurement & Length', 'Time & Calendar', 'Money', 'Shapes & Spatial Geometry', 'Data Handling', 'Logical Reasoning'],
      2: ['Numbers up to 999', 'Addition & Subtraction', 'Multiplication & Division', 'Halves & Quarters (Fractions)', 'Measurement & Time', 'Money', 'Shapes & Solids', 'Logical Reasoning'],
      3: ['Number Sense', 'Computation Operations', 'Fractions', 'Money', 'Length, Weight, Capacity, Time & Temperature', 'Geometry', 'Data Handling', 'Logical Reasoning'],
      4: ['Number Sense', 'Computation Operations', 'Fractions', 'Length, Weight, Capacity, Time & Money', 'Geometry', 'Data Handling', 'Logical Reasoning'],
      5: ['Number Sense', 'Computation Operations', 'Fractions and Decimals', 'Measurements', 'Angles', 'Perimeter and Area', 'Symmetry', 'Data Handling', 'Logical Reasoning']
    };
    const upperList = [
      'Number Systems & Operations',
      'Fractions, Decimals & Ratios',
      'Algebraic Equations & Patterns',
      'Geometry, Angles & Perimeter/Area',
      'Measurement & Data Handling',
      'Logical Reasoning & Achievers'
    ];
    const names = byClass[c] || upperList;
    baseList = names.map((name, i) => ({ name, duration: `${4 + (i % 2)} min` }));
  }

  const customForSelection = Array.isArray(customLessons)
    ? customLessons.filter(l => Number(l.classNumber) === c && normalizeSubjectId(l.subject) === subjectId)
    : [];

  if (!customForSelection.length) return baseList;

  const byLower = new Map(baseList.map(item => [item.name.toLowerCase(), { ...item }]));
  for (const custom of customForSelection) {
    const name = String(custom.chapter || '').trim();
    if (!name) continue;
    const key = name.toLowerCase();
    byLower.set(key, {
      name,
      duration: custom.durationLabel || `${Math.max(2, (custom.scenes?.length || 4))} min`,
      isCustom: true
    });
  }
  return Array.from(byLower.values());
}
