
REVOKE EXECUTE ON FUNCTION public.is_my_child(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_room_participant(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_opponent(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_my_child(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_room_participant(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_opponent(uuid) TO authenticated;
