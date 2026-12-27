import Std
namespace Oracle
structure State where
  spent : Nat
  used : List Nat
  revoked : Bool

def reserve (s : State) (cap limit amount nonce : Nat) : Option State :=
  if s.revoked = false ∧ nonce ∉ s.used ∧ 0 < amount ∧ amount ≤ limit ∧
      s.spent + amount ≤ cap then
    some {s with spent := s.spent + amount, used := nonce :: s.used}
  else none

theorem bounded (s t : State) (c l a n : Nat)
    (h : reserve s c l a n = some t) :
    t.spent ≤ c ∧ t.spent = s.spent + a ∧ a ≤ l := by
  unfold reserve at h
  split at h
  · rename_i ok
    cases h
    exact ⟨ok.2.2.2.2, rfl, ok.2.2.2.1⟩
  · contradiction

theorem noReplay (s t : State) (c l a n b : Nat)
    (h : reserve s c l a n = some t) : reserve t c l b n = none := by
  unfold reserve at h
  split at h
  · cases h
    simp [reserve]
  · contradiction

theorem revokedStops (s : State) (c l a n : Nat)
    (h : s.revoked = true) : reserve s c l a n = none := by
  simp [reserve, h]
end Oracle
#print axioms Oracle.bounded
#print axioms Oracle.noReplay
#print axioms Oracle.revokedStops
