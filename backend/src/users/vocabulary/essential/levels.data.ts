// So'zlarning CEFR darajasi (Oxford 3000/5000 ro'yxatlariga tayanib)
export const LEVELS: Record<string, string> = {
  A1: `above age light also always animal apartment ask august bad ball banana beach beautiful because best big bike black boat book bread breakfast
bus busy cake camera can card carrot cat chicken chocolate city clean close clothes computer country day december dinner doctor dog door
drink easy eat example expensive family famous feel few flower food football friend from fruit fun game garden glass great green help
holiday home horse hospital hotel hour january learn leg library life listen love many market meat meet meeting message month music never
often old open people place plan price red restaurant school see sell seven shop short sleep small sport stand start station street study
swim talk taxi tea test they think together town train travel two understand vegetable very visit wait walk watch water weather week work
world write year`,
  A2: `accident actually adult adventure advice agree alone along already arrive art article artist bake band bath bean beat behind bit boring
borrow bottom bridge bright career carefully catch celebrate center century chance chat choose clear climb cloud coach coast company cost
crowd cupboard customer decide describe description diary dictionary diet difference different dish drop duck east else end enjoy event ever
exam excellent exercise experience explore extra fact far flag foreign forward glad goal golf grass guide half hang happen health hear heart
hero hill history hole hurry invite island journey kilometer large later laugh leave lie line list local loud magazine mail match maybe meal
medicine member mirror mistake mix moon mountain natural nature neighbor nervous noise normal nurse ocean opinion passenger pet photograph
planet plastic plate pocket poem popular prize probably problem project pull quarter quiet quite rabbit race real recipe relax rest ride rock
sale save season secret set share shout single ski smell smile snake sound space special spider stairs star steal step still storm strange
surprise surprised taste terrible thief thin tour tower trip twin university usual village war wave wear weight wet wine wood yet
type such sign lift battery bite chart during kill web`,
  B1: `ability absorb accept achieve across active actual advance advertise advise afford against ahead aim alarm alcohol alive allow amaze among
amount announce annual anxious apart apology appear appreciate approach army arrange arrest arrow attach attend attitude attract available
average avoid awake award aware awful balance band barely base basic battle bean beauty behave behavior belief bend benefit beside bet
billion biology blame blind block board bone boot border boss bother brain branch brave breath breathe bucket bug burn bury bush calm cancel
candle capital captain capture cartoon cause ceiling certain challenge charge chase cheat cheer chemical chemistry chest chew chief citizen
claim classic clerk client cloth colleague comfort command common community commute compare completely complex concentrate concert
conclusion condition confidence confident confirm congratulate consider contact contain content contest contract control convince cotton
courage course cover crash create crew criticize curious curtain damage dare deal debate debt decrease delay delicious deliver depart
depend desert deserve desire destination destroy detect develop dig direct direction disappear disaster discover discuss disgust dive
divide donate double doubt downtown driveway duty eager earn edge effect effective effort electric electronic element elementary embarrass
emergency emotion encourage enemy enormous enter entertain entrance environment essential estimate eventually evidence examine exchange
excite exhibit exist expect expense experiment expert fail failure fair faith false fame familiar fantastic fare fashionable fault fear
feather feature festival fiction figure_out final firm fix flat flavor float flood flow focus fog forecast form formal former fortune found
frequently friendship fuel function fund funeral furniture further galaxy garage garbage gate generation generous genius gentle gentleman
geography giant gift grab grade grain grand grave greenhouse greet guarantee guard guilty habit handle height hidden hire honesty honor hook
hop however huge hunger identify ignore image imagine immediate immigrant impress impression include increase incredible independent inform
ingredient initial innocent insert inside insist inspect instance instead instructions instrument intelligence intend intention international
invent invest investigate involve issue jail jewel journal journalist joy judge junior label labor laboratory lack landscape language
laughter laundry lawyer lay layer lead legend lend length level limit liquid load loan locate log loss lower lung mad magic magical maintain
manage master material mechanic medical memory mental mention mess metal method military million miner mineral minister mission
monitor monk motion mud mystery narrow necessary neither net none notice novel nowadays obey observe obvious occupation occur odd officer
operation opportunity oppose opposite ordinary organize original otherwise outline overseas own pace pain pale participant participate path
patient pattern pause payment peace peak perform perhaps period permanent permission personality persuade philosophy physical physics plain
pleasant plenty poet pole policy polite populate portion positive pot pour poverty practical praise predict pressure pretend prevent pride
priest primary prince principal print process produce product profession professional professor profit pronounce proof proper propose
protect proud prove public publish punish pup pure purpose puzzle qualify quality quantity quit range rank rapidly rather raw react realize
recall receive recognize reef reflect refuse regular relative release religious remain remark remind remove rent repair report represent
require resemble respond response responsible retire reveal reward rid risk rob romantic rough route row ruins rush safety salary satellite
satisfied satisfy scale scare scene schedule scholarship scream secretary secure seed seek senior sense sensitive separate serve service
settle several severe shade shadow shake shape sharp sheet shelf shell shift shine shiver shoot shore shut signal significant silent silly
sincere sink site skip sleeve slip smart smooth sociable social society soil solution solve somewhat sort soul specific speech speed spill
spin spine spoken spread stable staff stage stain standard statistic status steady store strength stress stretch strict strike strip
stroll subtract succeed sudden suddenly suffer sufficient suggest super superior support suppose surf surgery surround suspect swear swing
sword symbol symptom system tail tale talent talkative task technology telescope temporary tense term terror theater theory therefore thick
think though threat throw tight tiny tip tissue tobacco tongue total totally tough toward tradition trap trash treasure trial trouble trust
tube tutor twist typical ugly underground uniform unique unite unless urge valley value various victim view violent vision volcano waste
weapon weigh wheel whether whisper wide witch within wonder wooden worse worth wrap yard zone
concern disturb factory force wealth potential possess obtain ought hurricane`,
  B2: `abstract abuse academy accompany accomplish accounting accuse adequate adjust admission agriculture alien amuse ancestor ancient angle
anxiety apparent appeal appliance appropriate approve approximate assume associate astronaut astronomy athlete atom attention attribute
automatically bare barrier basin basis beside bilingual bold bow breadth breed broad broom burden cage calculate capable carriage carve
cast caterpillar characteristic charitable clay clue colony comet commit committee compose compromise conclude consequence considerable
consist consult consume contrast contribute convert convey convict coral council county craft critic dash deck declare definite delicate
delight demonstrate depress despair despite devote differ dine dinosaur disabled disadvantage dormitory dull duke elementary else emerge
engage evil exhaust expose extraordinary extremely factual fascinate fertile fortunate foundation fragile fragment frame gradual grant
gravity gloom gulf handicap hardly heaven household idiom ideal immigrant imply incredible injustice inn innocence instant instruct intense
intent interfere lightly lone marvel merge moderate nevertheless overcome overwhelm passive perception pound preserve prime proceed pursue
puddle radiate recognition refrigerate regard regret reluctant resist resort resume ritual roam scholar sphere spectrum spite sue supplement
situated solitary thesis tear virtual vague`,
};

// So'z → daraja
export const WORD_LEVEL = new Map<string, string>();
for (const [level, text] of Object.entries(LEVELS)) {
  for (const word of text.split(/\s+/)) if (word && !WORD_LEVEL.has(word.replace("_", " "))) WORD_LEVEL.set(word.replace("_", " "), level);
}
