import { CANARY_STAGES, describeWeights, getSlots, setWeight, slotStatus } from './control.js';

function rollbackTarget({ blue, green }) {
  if (blue.weight === 100) return 'green';
  if (green.weight === 100) return 'blue';
  if (CANARY_STAGES.includes(green.weight)) return 'blue';
  if (CANARY_STAGES.includes(blue.weight)) return 'green';
  throw new Error('cannot identify the stable slot from the current split');
}

try {
  const before = await getSlots();
  const target = rollbackTarget(before);
  const status = slotStatus(target);
  if (status !== 'healthy') throw new Error(`target ${target} is ${status}; expected healthy`);
  const after = await setWeight(target, 100);
  console.log(`Rolled back to ${target}: ${describeWeights(after)} (confirmed by GET /state)`);
} catch (error) {
  console.error(`Rollback failed: ${error.message}`);
  process.exitCode = 1;
}
