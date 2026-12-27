pragma circom 2.1.6;
include "circomlib/circuits/comparators.circom";
include "circomlib/circuits/poseidon.circom";

// The caller constrains both operands to 30 bits.
template Pair() {
    signal input a;
    signal input b;
    signal output lo;
    signal output hi;
    component lt = LessThan(30);
    lt.in[0] <== a;
    lt.in[1] <== b;
    lo <== b + lt.out * (a-b);
    hi <== a+b-lo;
}

template Median() {
    signal input values[4];
    signal input salt;
    signal output median;
    signal output commitment;
    component check[4];
    component upper[4];
    component digest = Poseidon(5);
    for (var i=0; i<4; i++) {
        check[i] = Num2Bits(30);
        check[i].in <== values[i];
        upper[i] = LessEqThan(30);
        upper[i].in[0] <== values[i];
        upper[i].in[1] <== 1000000000;
        upper[i].out === 1;
        digest.inputs[i] <== values[i];
    }
    digest.inputs[4] <== salt;
    commitment <== digest.out;
    component left = Pair();
    component right = Pair();
    left.a <== values[0];
    left.b <== values[1];
    right.a <== values[2];
    right.b <== values[3];
    component lows = Pair();
    component highs = Pair();
    lows.a <== left.lo;
    lows.b <== right.lo;
    highs.a <== left.hi;
    highs.b <== right.hi;
    component middle = Pair();
    middle.a <== lows.hi;
    middle.b <== highs.lo;
    median <== middle.lo;
}

template Policy() {
    signal input values[4];
    signal input salt;
    signal output answer;
    signal output commitment;
    component batch = Median();
    for (var i=0; i<4; i++) { batch.values[i] <== values[i]; }
    batch.salt <== salt;
    signal w2 <== batch.median;
    component c3 = GreaterEqThan(30);
    c3.in[0] <== w2;
    c3.in[1] <== 100;
    signal w3 <== c3.out;
    answer <== w3;
    commitment <== batch.commitment;
}
component main = Policy();
