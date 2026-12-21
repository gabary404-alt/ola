import test from 'node:test'
import assert from 'node:assert/strict'
import {areas, targets} from '../src/anatomy.ts'
import {notes,reading,routeFor,series} from '../src/plans.ts'
import {moves} from '../src/training.ts'
test('Every area has coaching context and a source',()=>{
 for(const z of areas){
  const [line,source]=notes[z]
  assert.ok(line.length>24)
  assert.ok(reading[source][1].startsWith('https://'))
 }
})
test('All six routines use available exercises under both equipment settings',()=>{
 assert.equal(series.length,6)
 for(const [index] of series.entries())for(const gear of [true,false]){
  const steps=routeFor(index,gear)
  assert.ok(steps.length>=3&&steps.length<=5)
  assert.equal(new Set(steps.map(s=>s.focus)).size,steps.length)
  for(const {i,focus} of steps){
    assert.ok(targets(focus).includes(i))
    if(!gear)assert.equal(moves[i].weight,false)
    if(index===5)assert.equal(moves[i].mobility,true)
  }
 }
})
