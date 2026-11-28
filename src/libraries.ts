// The public names of OpenEuphoria 4.1's standard libraries, read from the
// `public` and `export` declarations in include/std/*.e. Each library's
// namespace is the one its file declares, so `stdseq:join` and `map:put` work
// without an `as` on the include.
//
// The common libraries are the ones Exercism solutions include most. Their
// names are offered whether or not the file includes them yet. The others are
// offered once the file includes them, or after their namespace.

export interface Library {
  path: string
  namespace: string
  common: boolean
  routines: readonly string[]
  types: readonly string[]
  constants: readonly string[]
}

const w = (names: string) => names.split(" ")

export const libraries: readonly Library[] = [
  {
    path: "std/sequence.e",
    namespace: "stdseq",
    common: true,
    routines: w(
      "add_item apply breakup build_list columnize combine extract fetch filter " +
      "flatten join mapping mid minsize pad_head pad_tail patch pivot project " +
      "remove_all remove_dups remove_item remove_subseq repeat_pattern " +
      "retain_all reverse rotate series shuffle sim_index slice split split_any " +
      "store transform transmute valid_index vslice"
    ),
    types: [],
    constants: w(
      "ADD_PREPEND ADD_APPEND ADD_SORT_UP ADD_SORT_DOWN ROTATE_LEFT " +
      "ROTATE_RIGHT STDFLTR_ALPHA BK_LEN BK_PIECES SEQ_NOALT RD_INPLACE " +
      "RD_PRESORTED RD_SORT COMBINE_UNSORTED COMBINE_SORTED"
    )
  },
  {
    path: "std/math.e",
    namespace: "math",
    common: true,
    routines: w(
      "abs approx arccos arccosh arcsin arcsinh arctanh atan2 ceil cosh deg2rad " +
      "ensure_in_list ensure_in_range exp fib frac gcd intdiv is_even " +
      "is_even_obj larger_of log10 max min mod or_all powof2 product rad2deg " +
      "rotate_bits round shift_bits sign sinh smaller_of sum tanh trunc"
    ),
    types: [],
    constants: w(
      "PI QUARTPI HALFPI TWOPI PISQR INVSQ2PI PHI E LN2 INVLN2 LN10 INVLN10 " +
      "SQRT2 HALFSQRT2 SQRT3 DEGREES_TO_RADIANS RADIANS_TO_DEGREES EULER_GAMMA " +
      "SQRTE"
    )
  },
  {
    path: "std/text.e",
    namespace: "text",
    common: true,
    routines: w(
      "dequote escape format keyvalues lower proper quote sprint trim trim_head " +
      "trim_tail upper wrap"
    ),
    types: [],
    constants: []
  },
  {
    path: "std/sort.e",
    namespace: "stdsort",
    common: true,
    routines: w(
      "custom_sort insertion_sort merge sort sort_columns"
    ),
    types: [],
    constants: w(
      "ASCENDING NORMAL_ORDER DESCENDING REVERSE_ORDER"
    )
  },
  {
    path: "std/search.e",
    namespace: "search",
    common: true,
    routines: w(
      "begins binary_search ends find_all find_all_but find_any find_each " +
      "find_nested find_replace is_in_list is_in_range lookup match_all " +
      "match_any match_replace rfind rmatch vlookup"
    ),
    types: [],
    constants: w(
      "NESTED_ANY NESTED_ALL NESTED_INDEX NESTED_BACKWARD"
    )
  },
  {
    path: "std/convert.e",
    namespace: "convert",
    common: true,
    routines: w(
      "atom_to_float32 atom_to_float64 atom_to_float80 bits_to_int bytes_to_int " +
      "float32_to_atom float64_to_atom float80_to_atom hex_text int_to_bits " +
      "int_to_bytes set_decimal_mark to_integer to_number to_string"
    ),
    types: [],
    constants: []
  },
  {
    path: "std/types.e",
    namespace: "types",
    common: true,
    routines: w(
      "char_test get_charsets set_charsets set_default_charsets"
    ),
    types: w(
      "ascii_string boolean cstring integer_array number_array sequence_array " +
      "string t_alnum t_alpha t_ascii t_boolean t_bytearray t_cntrl t_consonant " +
      "t_digit t_display t_graph t_identifier t_integer32 t_lower t_print " +
      "t_punct t_space t_specword t_text t_upper t_vowel t_xdigit"
    ),
    constants: w(
      "OBJ_UNASSIGNED OBJ_INTEGER OBJ_ATOM OBJ_SEQUENCE FALSE TRUE CS_FIRST " +
      "CS_ASCII CS_LAST INVALID_ROUTINE_ID NO_ROUTINE_ID"
    )
  },
  {
    path: "std/utils.e",
    namespace: "utils",
    common: true,
    routines: w(
      "assign iff iif"
    ),
    types: [],
    constants: []
  },
  {
    path: "std/io.e",
    namespace: "io",
    common: true,
    routines: w(
      "append_lines flush get_bytes get_dstring get_integer16 get_integer32 " +
      "lock_file process_lines put_integer16 put_integer32 read_file read_lines " +
      "seek unlock_file where write_file write_lines writef writefln"
    ),
    types: w(
      "byte_range file_number file_position lock_type"
    ),
    constants: w(
      "STDIN STDOUT STDERR SCREEN EOF LOCK_SHARED LOCK_EXCLUSIVE BINARY_MODE " +
      "TEXT_MODE UNIX_TEXT DOS_TEXT"
    )
  },
  {
    path: "std/get.e",
    namespace: "stdget",
    common: true,
    routines: w(
      "defaulted_value get value"
    ),
    types: [],
    constants: w(
      "GET_SUCCESS GET_EOF GET_FAIL GET_NOTHING GET_SHORT_ANSWER " +
      "GET_LONG_ANSWER"
    )
  },
  {
    path: "std/pretty.e",
    namespace: "pretty",
    common: true,
    routines: w(
      "pretty_print pretty_sprint"
    ),
    types: [],
    constants: w(
      "DISPLAY_ASCII INDENT START_COLUMN WRAP INT_FORMAT FP_FORMAT MIN_ASCII " +
      "MAX_ASCII MAX_LINES LINE_BREAKS"
    )
  },
  {
    path: "std/rand.e",
    namespace: "random",
    common: true,
    routines: w(
      "chance get_rand rand_range rnd rnd_1 roll sample set_rand"
    ),
    types: [],
    constants: []
  },
  {
    path: "std/primes.e",
    namespace: "primes",
    common: true,
    routines: w(
      "calc_primes next_prime prime_list"
    ),
    types: [],
    constants: []
  },
  {
    path: "std/stats.e",
    namespace: "stats",
    common: true,
    routines: w(
      "avedev average central_moment count emovavg geomean harmean kurtosis " +
      "largest median mode movavg range raw_frequency skewness small smallest " +
      "stdev sum sum_central_moments"
    ),
    types: [],
    constants: w(
      "ST_FULLPOP ST_SAMPLE ST_ALLNUM ST_IGNSTR ST_ZEROSTR"
    )
  },
  {
    path: "std/unittest.e",
    namespace: "unittest",
    common: true,
    routines: w(
      "assert set_accumulate_summary set_test_abort set_test_verbosity " +
      "set_wait_on_summary test_equal test_fail test_false test_not_equal " +
      "test_pass test_report test_true"
    ),
    types: [],
    constants: w(
      "TEST_QUIET TEST_SHOW_FAILED_ONLY TEST_SHOW_ALL"
    )
  },
  {
    path: "std/map.e",
    namespace: "map",
    common: false,
    routines: w(
      "calc_hash clear compare copy for_each get has keys load_map nested_get " +
      "nested_put new new_extra new_from_kvpairs new_from_string optimize pairs " +
      "put rehash remove save_map size statistics threshold type_of values"
    ),
    types: w(
      "map"
    ),
    constants: w(
      "PUT ADD SUBTRACT MULTIPLY DIVIDE APPEND CONCAT LEAVE NUM_ENTRIES " +
      "NUM_IN_USE NUM_BUCKETS LARGEST_BUCKET SMALLEST_BUCKET AVERAGE_BUCKET " +
      "STDEV_BUCKET SM_TEXT SM_RAW"
    )
  },
  {
    path: "std/regex.e",
    namespace: "regex",
    common: false,
    routines: w(
      "all_matches error_message error_to_string escape find find_all " +
      "find_replace find_replace_callback find_replace_limit get_ovector_size " +
      "has_match is_match matches new option_spec_to_string split split_limit"
    ),
    types: w(
      "option_spec regex"
    ),
    constants: w(
      "DEFAULT CASELESS MULTILINE DOTALL EXTENDED ANCHORED DOLLAR_ENDONLY EXTRA " +
      "NOTBOL NOTEOL UNGREEDY NOTEMPTY UTF8 NO_AUTO_CAPTURE NO_UTF8_CHECK " +
      "AUTO_CALLOUT PARTIAL DFA_SHORTEST DFA_RESTART FIRSTLINE DUPNAMES " +
      "NEWLINE_CR NEWLINE_LF NEWLINE_CRLF NEWLINE_ANY NEWLINE_ANYCRLF " +
      "BSR_ANYCRLF BSR_UNICODE STRING_OFFSETS ERROR_NOMATCH ERROR_NULL " +
      "ERROR_BADOPTION ERROR_BADMAGIC ERROR_UNKNOWN_OPCODE ERROR_UNKNOWN_NODE " +
      "ERROR_NOMEMORY ERROR_NOSUBSTRING ERROR_MATCHLIMIT ERROR_CALLOUT " +
      "ERROR_BADUTF8 ERROR_BADUTF8_OFFSET ERROR_PARTIAL ERROR_BADPARTIAL " +
      "ERROR_INTERNAL ERROR_BADCOUNT ERROR_DFA_UITEM ERROR_DFA_UCOND " +
      "ERROR_DFA_UMLIMIT ERROR_DFA_WSSIZE ERROR_DFA_RECURSE " +
      "ERROR_RECURSIONLIMIT ERROR_NULLWSLIMIT ERROR_BADNEWLINE ERROR_BADOFFSET " +
      "ERROR_SHORTUTF8 ERROR_SHORTUTF16 ERROR_RECURSELOOP ERROR_JIT_STACKLIMIT " +
      "ERROR_BADMODE ERROR_BADENDIANNESS ERROR_DFA_BADRESTART " +
      "ERROR_JIT_BADOPTION ERROR_BADLENGTH ERROR_UNSET"
    )
  },
  {
    path: "std/datetime.e",
    namespace: "datetime",
    common: false,
    routines: w(
      "add days_in_month days_in_year diff format from_date from_unix " +
      "is_leap_year new new_time now now_gmt parse subtract to_unix weeks_day " +
      "years_day"
    ),
    types: w(
      "datetime"
    ),
    constants: w(
      "YEAR MONTH DAY HOUR MINUTE SECOND YEARS MONTHS WEEKS DAYS HOURS MINUTES " +
      "SECONDS DATE"
    )
  },
  {
    path: "std/stack.e",
    namespace: "stack",
    common: false,
    routines: w(
      "at clear dup is_empty last new peek_end peek_top pop push set size swap " +
      "top"
    ),
    types: w(
      "stack"
    ),
    constants: w(
      "FIFO FILO"
    )
  },
  {
    path: "std/filesys.e",
    namespace: "filesys",
    common: false,
    routines: w(
      "abbreviate_path absolute_path canonical_path chdir checksum " +
      "clear_directory copy_file create_directory create_file curdir " +
      "current_dir defaultext delete_file dir dir_size dirname disk_metrics " +
      "disk_size driveid file_exists file_length file_timestamp file_type " +
      "filebase fileext filename init_curdir join_path locate_file move_file " +
      "pathinfo pathname remove_directory rename_file split_path temp_file " +
      "walk_dir"
    ),
    types: w(
      "case_flagset_type"
    ),
    constants: w(
      "EOL D_NAME D_ATTRIBUTES D_SIZE D_YEAR D_MONTH D_DAY D_HOUR D_MINUTE " +
      "D_SECOND D_MILLISECOND D_ALTNAME W_BAD_PATH W_SKIP_DIRECTORY PATH_DIR " +
      "PATH_FILENAME PATH_BASENAME PATH_FILEEXT PATH_DRIVEID AS_IS TO_LOWER " +
      "CORRECT TO_SHORT FILETYPE_UNDEFINED FILETYPE_NOT_FOUND FILETYPE_FILE " +
      "FILETYPE_DIRECTORY SECTORS_PER_CLUSTER BYTES_PER_SECTOR " +
      "NUMBER_OF_FREE_CLUSTERS TOTAL_NUMBER_OF_CLUSTERS TOTAL_BYTES FREE_BYTES " +
      "USED_BYTES COUNT_DIRS COUNT_FILES COUNT_SIZE COUNT_TYPES EXT_NAME " +
      "EXT_COUNT EXT_SIZE"
    )
  },
  {
    path: "std/console.e",
    namespace: "console",
    common: false,
    routines: w(
      "allow_break any_key attr_to_colors check_break colors_to_attr cursor " +
      "display display_text_image free_console get_screen_char has_console " +
      "key_codes maybe_any_key prompt_number prompt_string put_screen_char " +
      "save_text_image set_keycodes text_rows wait_key"
    ),
    types: w(
      "positive_int"
    ),
    constants: []
  },
  {
    path: "std/os.e",
    namespace: "os",
    common: false,
    routines: w(
      "get_pid instance is_win_nt setenv sleep uname unsetenv"
    ),
    types: [],
    constants: w(
      "WIN32 WINDOWS LINUX OSX OPENBSD NETBSD FREEBSD"
    )
  },
  {
    path: "std/wildcard.e",
    namespace: "wildcard",
    common: false,
    routines: w(
      "is_match"
    ),
    types: [],
    constants: []
  },
  {
    path: "std/base64.e",
    namespace: "base64",
    common: false,
    routines: w(
      "decode encode"
    ),
    types: [],
    constants: []
  }
]
