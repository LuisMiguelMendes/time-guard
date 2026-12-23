-- Privilégios SQL são distintos das policies de RLS. Estas concessões
-- permitem as operações usadas pelo app; as policies existentes continuam
-- controlando quais linhas cada usuário autenticado pode acessar.
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.capsules to authenticated;
grant select, delete on public.capsule_members to authenticated;
grant select, insert, delete on public.items to authenticated;
grant select, update on public.notifications to authenticated;
