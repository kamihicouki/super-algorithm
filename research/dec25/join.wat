(module
 (memory (export "memory") 1)
 (func $read (param $i i32) (param $base i32) (result i32)
  (i32.load (i32.shl (i32.add (local.get $i) (local.get $base)) (i32.const 2))))
 (func (export "join") (result i32)
  (local $a i32)(local $b i32)(local $lo i32)(local $hi i32)(local $k i32)(local $cost i32)(local $best i32)
  (local.set $best (i32.const 2147483647))
  (loop $outer
   (local.set $b (i32.const 50))
   (loop $inner
    (block $skip
     (br_if $skip (i32.and (call $read (local.get $a)(i32.const 150))(call $read (local.get $b)(i32.const 150))))
     (local.set $lo (i32.and (call $read (local.get $a)(i32.const 300))(call $read (local.get $b)(i32.const 300))))
     (local.set $hi (i32.and (call $read (local.get $a)(i32.const 400))(call $read (local.get $b)(i32.const 400))))
     (br_if $skip (i32.eqz (i32.or (local.get $lo)(local.get $hi))))
     (local.set $k (select (i32.ctz (local.get $lo))(i32.add (i32.const 32)(i32.ctz (local.get $hi)))(local.get $lo)))
     (local.set $cost (i32.add (call $read (local.get $k)(i32.const 100))
       (i32.add (call $read (local.get $a)(i32.const 0))(call $read (local.get $b)(i32.const 0)))))
     (if (i32.lt_s (local.get $cost)(local.get $best))(then (local.set $best (local.get $cost)))))
    (local.set $b (i32.add (local.get $b)(i32.const 1)))
    (br_if $inner (i32.lt_s (local.get $b)(i32.const 100))))
   (local.set $a (i32.add (local.get $a)(i32.const 1)))
   (br_if $outer (i32.lt_s (local.get $a)(i32.const 50))))
  (local.get $best)))
