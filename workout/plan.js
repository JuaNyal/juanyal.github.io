// The training plan. Edit this file to change exercises, sets, reps or rest.
//   lo/hi  rep range (or seconds when unit is 'sec')
//   rest   seconds between sets        work  seconds one set takes (default 40)
//   inc    lb to add once every set reaches `hi` (0 = progress by reps or time)
//   alts   what to do when the equipment is taken
// Keep each `id` stable: logged history is looked up by it.
// After editing any file here, bump VERSION in sw.js so phones pick it up.
const ex = (id, name, sets, lo, hi, rest, inc, cue, alts = [], extra = {}) =>
  ({ id, name, sets, lo, hi, rest, inc, cue, alts: alts.map(([id, name]) => ({ id, name })), work: 40, unit: 'reps', ...extra });
const abs = { abs: true };
const side = { per: 'side', work: 60 };

export const DAYS = [
  {
    id: 1, name: 'Legs', focus: 'Squat, hinge, single-leg, calves',
    warmup: '5 min bike or incline walk, 10 bodyweight squats, 10 leg swings each side, then 2–3 lighter sets of squats.',
    exercises: [
      ex('back-squat', 'Back squat', 4, 4, 6, 150, 10, 'Brace before you descend. Drive up through your whole foot.', [['front-squat', 'Front squat'], ['leg-press', 'Leg press']]),
      ex('romanian-deadlift', 'Romanian deadlift', 3, 6, 8, 120, 10, 'Push your hips back, soft knees, bar close to your legs.', [['db-rdl', 'Dumbbell Romanian deadlift'], ['hip-thrust', 'Barbell hip thrust']]),
      ex('split-squat', 'Bulgarian split squat', 3, 8, 10, 75, 5, 'Log the weight of one dumbbell. Lower under control.', [['walking-lunge', 'Dumbbell lunge'], ['step-up', 'Dumbbell step-up']], { per: 'leg', work: 70 }),
      ex('leg-curl', 'Leg curl', 3, 10, 12, 60, 5, 'Take three seconds to lower each rep.', [['ball-curl', 'Stability ball leg curl']]),
      ex('calf-raise', 'Standing calf raise', 3, 10, 15, 45, 10, 'Pause at the top and at the stretch.', [['seated-calf', 'Seated calf raise']]),
      ex('knee-raise', 'Hanging knee raise', 3, 10, 15, 45, 0, 'Curl your pelvis up. No swinging.', [['reverse-crunch', 'Reverse crunch']], abs),
      ex('plank', 'Plank', 3, 40, 60, 30, 0, 'Squeeze your glutes and pull elbows toward toes.', [['bear-hold', 'Bear plank hold']], { ...abs, unit: 'sec', work: 50 }),
    ],
  },
  {
    id: 2, name: 'Arms', focus: 'Biceps and triceps',
    warmup: '5 min rower, 15 band pull-aparts, 10 push-ups, then 2 lighter sets of close-grip bench.',
    exercises: [
      ex('close-grip-bench', 'Close-grip bench press', 4, 5, 7, 120, 5, 'Hands about shoulder width, elbows tucked.', [['dips', 'Dips'], ['close-grip-db', 'Close-grip dumbbell press']]),
      ex('chin-up', 'Chin-up', 4, 5, 8, 120, 5, 'Palms facing you. Use a band if you can’t reach 5. Log added weight only.', [['underhand-pulldown', 'Underhand pulldown']]),
      ex('ez-curl', 'EZ-bar curl', 3, 8, 10, 75, 5, 'Elbows pinned to your sides. No leaning back.', [['db-curl', 'Dumbbell curl'], ['cable-curl', 'Cable curl']]),
      ex('overhead-ext', 'Overhead cable extension', 3, 8, 12, 60, 5, 'Full stretch behind your head, then lock out.', [['skullcrusher', 'EZ-bar skullcrusher']]),
      ex('hammer-curl', 'Hammer curl', 3, 10, 12, 60, 5, 'Thumbs up all the way. Log one dumbbell.', [['rope-hammer', 'Rope hammer curl']]),
      ex('pressdown', 'Rope pressdown', 3, 10, 12, 45, 5, 'Spread the rope at the bottom.', [['bench-dip', 'Bench dip']]),
      ex('cable-crunch', 'Cable crunch', 3, 10, 15, 45, 5, 'Ribs toward hips. Keep your hips still.', [['weighted-crunch', 'Weighted crunch']], abs),
      ex('side-plank', 'Side plank', 2, 25, 40, 30, 0, 'Straight line from head to heels.', [['suitcase-hold', 'Suitcase hold']], { ...abs, ...side, unit: 'sec', work: 75 }),
    ],
  },
  {
    id: 3, name: 'Back, shoulders & chest', focus: 'Press and pull',
    warmup: '5 min rower, 15 band pull-aparts, 10 shoulder circles each way, then 2–3 lighter sets of bench.',
    exercises: [
      ex('bench', 'Bench press', 4, 4, 6, 120, 5, 'Shoulder blades back and down, feet planted. Use a spotter or safeties.', [['db-bench', 'Dumbbell bench press'], ['machine-press', 'Machine chest press']]),
      ex('row', 'Barbell row', 3, 6, 8, 105, 5, 'Pull to your lower ribs with a flat back.', [['cable-row', 'Seated cable row'], ['db-row', 'Chest-supported dumbbell row']]),
      ex('db-shoulder-press', 'Seated dumbbell shoulder press', 3, 6, 8, 105, 5, 'Ribs down, no arching. Log one dumbbell.', [['machine-shoulder', 'Machine shoulder press']]),
      ex('pulldown', 'Lat pulldown', 3, 8, 10, 75, 5, 'Drive your elbows to your pockets.', [['pull-up', 'Pull-up']]),
      ex('lateral-raise', 'Lateral raise', 3, 12, 15, 45, 5, 'Light weight, lead with your elbows. Log one dumbbell.', [['cable-lateral', 'Cable lateral raise']]),
      ex('face-pull', 'Face pull', 3, 12, 15, 45, 5, 'Pull to your forehead and rotate your thumbs back.', [['rear-delt-fly', 'Rear delt fly']]),
      ex('dead-bug', 'Dead bug', 3, 8, 12, 30, 0, 'Keep your lower back pressed into the floor.', [['bird-dog', 'Bird dog']], { ...abs, ...side }),
      ex('pallof', 'Pallof press', 2, 10, 12, 30, 5, 'Don’t let the cable turn you.', [['plank-tap', 'Plank shoulder tap']], { ...abs, ...side }),
    ],
  },
  {
    id: 4, name: 'Strength & abs', focus: 'Heavy lifts, then a long core block',
    warmup: '5 min bike, 10 hip hinges, 10 glute bridges, then 3 lighter sets of deadlifts.',
    exercises: [
      ex('trap-deadlift', 'Trap bar deadlift', 4, 3, 5, 150, 10, 'Push the floor away. Reset every rep and stop if your back rounds.', [['deadlift', 'Barbell deadlift']]),
      ex('push-press', 'Push press', 3, 3, 5, 120, 5, 'Short dip, fast drive, lock out overhead.', [['landmine-press', 'Landmine press']]),
      ex('farmer-carry', 'Farmer’s carry', 3, 30, 45, 75, 5, 'Tall posture, quick steps. Log one hand’s weight.', [['trap-carry', 'Trap bar carry']], { unit: 'sec' }),
      ex('ab-wheel', 'Ab wheel rollout', 3, 6, 12, 45, 0, 'Tuck your hips and only go as far as your back stays flat.', [['ball-rollout', 'Stability ball rollout']], abs),
      ex('leg-raise', 'Hanging leg raise', 3, 8, 12, 45, 0, 'Bend your knees if you start to swing.', [['captains-chair', 'Captain’s chair leg raise']], abs),
      ex('decline-situp', 'Weighted decline sit-up', 3, 10, 15, 45, 5, 'Hold a plate at your chest. Roll up and down slowly.', [['weighted-situp', 'Weighted sit-up']], abs),
      ex('woodchop', 'Cable woodchop', 3, 10, 12, 30, 5, 'Turn through your ribs, arms long.', [['russian-twist', 'Russian twist']], { ...abs, ...side }),
      ex('hollow-hold', 'Hollow hold', 3, 20, 40, 30, 0, 'Lower back glued down. Bend your knees to make it easier.', [['v-sit', 'Tuck hold']], { ...abs, unit: 'sec' }),
    ],
  },
];
