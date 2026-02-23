NOTES = ['DO','DO#','RE','RE#','MI','FA','FA#','SOL','SOL#','LA','LA#','SI']
ALT_MAP = {'REb':'DO#','MIb':'RE#','SOLb':'FA#','LAb':'SOL#','SIb':'LA#'}

def normalize_key(key):
    if not key:
        return key
    k = key.strip().upper()
    return ALT_MAP.get(k, k)

def semitone_index(key):
    k = normalize_key(key)
    if k in NOTES:
        return NOTES.index(k)
    raise ValueError(f"Key desconocida: {key}")

def semitone_shift(from_key, to_key):
    i_from = semitone_index(from_key)
    i_to = semitone_index(to_key)
    return (i_to - i_from) % 12