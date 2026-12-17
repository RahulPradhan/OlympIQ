const CORE_LESSONS = {
  numbers: {
    visualType: 'place-value',
    keyFormula: 'Place Value = Face Value × Position Value (1, 10, 100, 1000...)',
    scenes: [
      {
        tag: 'Concept',
        title: 'Understanding Place Value & Face Value',
        narration: 'Every digit in a number has two values: its face value, which never changes, and its place value, which depends on its position.',
        caption: 'In 4,352: Face value of 3 is always 3, while its place value is 3 hundreds = 300.',
        bullets: ['Units (Ones) = × 1', 'Tens = × 10', 'Hundreds = × 100', 'Thousands = × 1,000'],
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
        bullets: ['Draw NESW compass quickly for turn problems', 'Count individual small shapes + combined big shapes in counting-triangle questions']
      }
    ]
  }
};

function matchLessonKey(chapterTitle = '') {
  const s = String(chapterTitle).toLowerCase();
  if (s.includes('fraction') || s.includes('decimal') || s.includes('ratio')) return 'fractions';
  if (s.includes('money') || s.includes('coin') || s.includes('bill')) return 'money';
  if (s.includes('length') || s.includes('weight') || s.includes('capacity') || s.includes('measure') || s.includes('time') || s.includes('temperature')) return 'measurement';
  if (s.includes('geometry') || s.includes('angle') || s.includes('perimeter') || s.includes('area') || s.includes('symmetry') || s.includes('shape') || s.includes('triangle')) return 'geometry';
  if (s.includes('data') || s.includes('graph') || s.includes('stat')) return 'data';
  if (s.includes('logic') || s.includes('reason') || s.includes('pattern')) return 'logical';
  if (s.includes('operation') || s.includes('add') || s.includes('sub') || s.includes('multi') || s.includes('div') || s.includes('factor') || s.includes('algebra') || s.includes('equation')) return 'operations';
  return 'numbers';
}

export function buildChapterLesson({ classNumber = 5, subject = 'Mathematics', chapter = 'Number Sense' }) {
  const key = matchLessonKey(chapter);
  const template = CORE_LESSONS[key] || CORE_LESSONS.numbers;
  return {
    title: chapter,
    subtitle: `Class ${classNumber} · ${subject} · Interactive Animated Lesson`,
    visualType: template.visualType,
    keyFormula: template.keyFormula,
    scenes: template.scenes
  };
}

export function getChaptersForSelection(classNumber = 5, subjectId = 'maths') {
  const c = Number(classNumber) || 5;
  if (subjectId === 'science') {
    return [
      { name: 'Living & Non-Living Things', duration: '4 min' },
      { name: 'Plants, Food Chains & Adaptations', duration: '5 min' },
      { name: 'Human Body & Health', duration: '5 min' },
      { name: 'Matter, Force, Work & Energy', duration: '5 min' },
      { name: 'Earth, Weather & Our Universe', duration: '4 min' },
      { name: 'Logical Reasoning for Science', duration: '4 min' }
    ];
  }
  if (subjectId === 'english') {
    return [
      { name: 'Nouns, Pronouns & Adjectives', duration: '4 min' },
      { name: 'Verbs, Tenses & Agreement', duration: '5 min' },
      { name: 'Synonyms, Antonyms & Idioms', duration: '4 min' },
      { name: 'Reading Comprehension Inference', duration: '5 min' },
      { name: 'Spoken & Written Expression', duration: '4 min' }
    ];
  }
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
  return names.map((name, i) => ({ name, duration: `${4 + (i % 2)} min` }));
}
