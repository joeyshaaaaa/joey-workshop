import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { FishingStateMachine, FISHING_STATES } from '../src/fishing-state.js';

const here = dirname(fileURLToPath(import.meta.url));
const assetsDir = join(here, '../assets');

function seededRng(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function advance(machine, totalSec, stepDt = 0.04) {
  let elapsed = 0;
  while (elapsed < totalSec) {
    const dt = Math.min(stepDt, totalSec - elapsed);
    machine.step(dt);
    elapsed += dt;
  }
}

test('完整钓鱼主流程：蓄力抛竿 -> 等待咬钩 -> 收线控张力 -> 上岸 -> 返回可抛竿', () => {
  const catches = [];
  const results = [];
  let nibbles = 0;

  const m = new FishingStateMachine({
    rng: seededRng(7),
    onNibble: () => { nibbles += 1; },
    onCatch: (rec) => catches.push(rec),
    onResult: (res) => results.push(res),
  });

  assert.equal(m.state, FISHING_STATES.INACTIVE);
  m.start();
  assert.equal(m.state, FISHING_STATES.IDLE);

  // Charge and release cast
  m.pressInput('ptr:1');
  assert.equal(m.state, FISHING_STATES.CHARGING);
  advance(m, 0.5);
  m.releaseInput('ptr:1');
  assert.equal(m.state, FISHING_STATES.CASTING);

  // Wait for splashdown
  advance(m, 0.7);
  assert.equal(m.state, FISHING_STATES.WAITING);

  // Wait until fish bites naturally
  advance(m, 6.0);
  assert.equal(m.state, FISHING_STATES.BITING);
  assert.ok(nibbles >= 1, 'should fire at least one nibble before bite');

  // Hook set -> reeling
  m.pressInput('ptr:1');
  assert.equal(m.state, FISHING_STATES.REELING);

  // Smart reel loop: hold when calm & safe tension, release during thrashing
  for (let i = 0; i < 400 && m.state === FISHING_STATES.REELING; i++) {
    const shouldHold = m.fishPhase === 'calm' && m.tension < 0.72;
    if (shouldHold && !m.isHolding) m.pressInput('ptr:1');
    if (!shouldHold && m.isHolding) m.releaseInput('ptr:1');
    m.step(0.04);
  }

  assert.equal(m.state, FISHING_STATES.LANDED);
  assert.equal(catches.length, 1);
  assert.equal(results.length, 1);
  assert.equal(results[0].outcome, 'caught');
  assert.equal(m.isHolding, false);

  // Dismissing landed with click/tap returns cleanly to idle and release does NOT auto-cast
  advance(m, 0.6);
  m.pressInput('ui:primary');
  assert.equal(m.state, FISHING_STATES.IDLE);
  assert.equal(m.isHolding, false);
  m.releaseInput('ui:primary');
  assert.equal(m.state, FISHING_STATES.IDLE, 'releasing dismiss click must not start charging/casting');
  assert.equal(m.castId, 1);
});

test('轻触快抛、主动错过咬钩与提前收竿都能干净回到 idle', () => {
  const results = [];
  const m = new FishingStateMachine({
    rng: seededRng(13),
    onResult: (r) => results.push(r),
  });
  m.start();

  // Quick tap cast (< 0.14s) uses comfortable default power (0.48)
  m.pressInput('touch:1');
  m.step(0.04);
  m.releaseInput('touch:1');
  assert.equal(m.state, FISHING_STATES.CASTING);
  assert.equal(m.castPower, 0.48);

  advance(m, 0.7);
  assert.equal(m.state, FISHING_STATES.WAITING);

  // Fast trigger bite, then deliberately miss by letting bite window expire
  const biteRes = m.debugTriggerBite('golden-carp');
  assert.equal(biteRes.ok, true);
  assert.equal(m.state, FISHING_STATES.BITING);

  advance(m, 3.0);
  assert.equal(m.state, FISHING_STATES.MISSED);
  assert.equal(results.length, 1);
  assert.equal(results[0].outcome, 'missed');

  advance(m, 1.6);
  assert.equal(m.state, FISHING_STATES.IDLE);

  // Second cast: pull early during waiting
  m.pressInput('ptr:2');
  m.step(0.2);
  m.releaseInput('ptr:2');
  advance(m, 0.7);
  assert.equal(m.state, FISHING_STATES.WAITING);
  m.pressInput('ptr:2');
  m.releaseInput('ptr:2');
  assert.equal(m.state, FISHING_STATES.MISSED);
  assert.equal(results.length, 2);
  assert.equal(results[1].outcome, 'early_pull');

  advance(m, 1.6);
  assert.equal(m.state, FISHING_STATES.IDLE);
});

test('边界条件：鱼咬钩时切后台 + 巨幅 dt 跳变，不重复结算且不卡输入', () => {
  const results = [];
  const catches = [];
  const m = new FishingStateMachine({
    rng: seededRng(99),
    onCatch: (c) => catches.push(c),
    onResult: (r) => results.push(r),
  });
  m.start();

  // Cast -> wait -> trigger bite
  m.pressInput('ptr:1');
  m.step(0.2);
  m.releaseInput('ptr:1');
  advance(m, 0.7);
  m.debugTriggerBite();
  assert.equal(m.state, FISHING_STATES.BITING);

  // Simulate background tab switch while holding input
  m.pressInput('key:Space'); // accidentally enters reeling or holding right at switch edge
  m.suspend('interrupted_background');
  // Repeated suspend calls + huge dt spike after returning from 60s background sleep
  m.suspend('interrupted_background');
  m.step(60.0);

  assert.equal(m.state, FISHING_STATES.IDLE);
  assert.equal(m.isHolding, false);
  assert.equal(catches.length, 0);
  assert.equal(results.length, 1, 'must settle at most once per cast');
  assert.equal(results[0].outcome, 'interrupted_background');

  // Next cast must work normally without stuck input
  m.pressInput('ptr:9');
  assert.equal(m.state, FISHING_STATES.CHARGING);
  m.step(0.25);
  m.releaseInput('ptr:9');
  assert.equal(m.state, FISHING_STATES.CASTING);
});

test('边界条件：收线中途离开水边，重复调用不重复结算，回岸后恢复正常', () => {
  const results = [];
  const catches = [];
  let endCount = 0;

  const m = new FishingStateMachine({
    rng: seededRng(101),
    onCatch: (c) => catches.push(c),
    onResult: (r) => results.push(r),
    onEnd: () => { endCount += 1; },
  });
  m.start();

  m.pressInput('ptr:1');
  m.step(0.3);
  m.releaseInput('ptr:1');
  advance(m, 0.7);
  m.debugTriggerBite('sunset-koi');
  m.pressInput('ptr:1'); // enter reeling while holding
  advance(m, 0.4);
  assert.equal(m.state, FISHING_STATES.REELING);
  assert.equal(m.isHolding, true);

  // Leave shore mid-reel, then call leaveShore 3 more times + try pressing input while away
  m.leaveShore();
  m.leaveShore();
  m.leaveShore();
  assert.equal(m.pressInput('ptr:2'), false);

  assert.equal(m.state, FISHING_STATES.INACTIVE);
  assert.equal(m.isHolding, false);
  assert.equal(catches.length, 0);
  assert.equal(results.length, 1);
  assert.equal(results[0].outcome, 'aborted_leave');
  assert.equal(endCount, 1);

  // Return to shore and verify next cast + escape hook works cleanly
  m.enterShore();
  assert.equal(m.state, FISHING_STATES.IDLE);

  m.pressInput('ptr:3');
  m.step(0.25);
  m.releaseInput('ptr:3');
  advance(m, 0.7);
  m.debugTriggerBite();
  m.pressInput('ptr:3');
  const esc = m.debugTriggerEscape('line_snap');
  assert.equal(esc.ok, true);
  assert.equal(m.state, FISHING_STATES.ESCAPED);
  assert.equal(results.length, 2);
  assert.equal(results[1].outcome, 'escaped_tension');
  // Calling escape again must fail safely without double settlement
  const esc2 = m.debugTriggerEscape('line_snap');
  assert.equal(esc2.ok, false);
  assert.equal(results.length, 2);
});

test('边界条件：多指并发按压与狂点不卡死、不双结算', () => {
  const results = [];
  const m = new FishingStateMachine({
    rng: seededRng(202),
    onResult: (r) => results.push(r),
  });
  m.start();

  // Two simultaneous touch points during charging
  m.pressInput('touch:1');
  m.pressInput('touch:2');
  m.step(0.3);
  // Lifting only one finger must keep charging cleanly
  m.releaseInput('touch:1');
  assert.equal(m.state, FISHING_STATES.CHARGING);
  assert.equal(m.isHolding, true);
  // Lifting second finger launches cast
  m.releaseInput('touch:2');
  assert.equal(m.state, FISHING_STATES.CASTING);
  assert.equal(m.isHolding, false);

  // Spam 15 clicks during casting
  for (let i = 0; i < 15; i++) {
    m.pressInput(`spam:${i}`);
    m.releaseInput(`spam:${i}`);
  }
  assert.equal(m.state, FISHING_STATES.CASTING);
  assert.equal(results.length, 0);
});

test('左右拉竿反控机制：反方向拉竿进度更快、张力更低，中断后自动回正', () => {
  function runWithSteerMode(mode) {
    const m = new FishingStateMachine({ rng: seededRng(77) });
    m.start();
    m.pressInput('ptr:1');
    m.step(0.25);
    m.releaseInput('ptr:1');
    advance(m, 0.7);
    m.debugTriggerBite('sunset-koi');
    m.pressInput('ptr:1'); // enter reeling while holding

    for (let i = 0; i < 20; i++) {
      const steer =
        mode === 'counter' ? -m.fishSwimDir : mode === 'same' ? m.fishSwimDir : 0;
      m.setSteer(steer);
      m.step(0.04);
    }
    return {
      progress: m.reelProgress,
      tension: m.tension,
      steerMatch: m.steerMatch,
      machine: m,
    };
  }

  const counter = runWithSteerMode('counter');
  const neutral = runWithSteerMode('neutral');
  const same = runWithSteerMode('same');

  assert.equal(counter.steerMatch, 'counter');
  assert.equal(same.steerMatch, 'same');
  assert.ok(counter.progress > neutral.progress, 'counter-pull should reel faster than neutral');
  assert.ok(counter.tension < neutral.tension, 'counter-pull should accumulate less tension than neutral');
  assert.ok(same.tension > neutral.tension, 'pulling same direction should accumulate higher tension');

  // Interrupting mid-steer must cleanly zero rodSteer
  counter.machine.suspend('interrupted_background');
  assert.equal(counter.machine.rodSteer, 0);
  assert.equal(counter.machine.state, FISHING_STATES.IDLE);
});

test('导出的 7 个 GLB 模型全部符合 glTF 2.0 且关键动画节点齐全', async () => {
  const loader = new GLTFLoader();
  const checks = [
    ['bamboo-rod.glb', ['RodSeg1', 'RodSeg2', 'RodSeg3', 'RodSeg4', 'RodSeg5', 'RodTip', 'ReelCrank']],
    ['wooden-bobber.glb', ['LineEyelet', 'BobberUpperDome', 'BobberAntennaTip']],
    ['fish-creel.glb', ['CreelWovenBody', 'CreelLidPivot', 'CreelRopeStrap', 'CreelFishCharm']],
    ['fish-golden-carp.glb', ['TailPivot', 'LeftFinPivot', 'RightFinPivot', 'MouthAnchor', 'MouthLip', 'AnalFin']],
    ['fish-jade-perch.glb', ['TailPivot', 'MouthAnchor', 'MouthLip', 'AnalFin']],
    ['fish-sunset-koi.glb', ['TailPivot', 'MouthAnchor', 'MouthLip', 'AnalFin']],
    ['fish-moon-loach.glb', ['TailPivot', 'MouthAnchor', 'MouthLip', 'AnalFin']],
  ];

  for (const [file, nodes] of checks) {
    const buf = await readFile(join(assetsDir, file));
    assert.equal(buf.toString('ascii', 0, 4), 'glTF', `${file} magic header`);
    assert.equal(buf.readUInt32LE(4), 2, `${file} glTF version 2`);
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    const gltf = await loader.parseAsync(ab, '');
    for (const nodeName of nodes) {
      assert.ok(gltf.scene.getObjectByName(nodeName), `${file} missing node ${nodeName}`);
    }
  }
});
