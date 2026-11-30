/**
 * The emoji a picker offers when it is not given its own: Unicode's, up to
 * Emoji 15.0, with English names and a few words to find each by. One per
 * person, without the variants by gender.
 *
 * Written as one string a category, since an object each would be four times
 * the size. A line is the emoji, its name and its words, and starts with a
 * star when it takes a skin tone.
 */

/** A name, what the dial shows for it, and its emoji, one a line. */
export const EMOJI_DATA: readonly (readonly [value: string, label: string, icon: string, lines: string])[] = [
  [
    'smileys',
    'Smileys',
    '😀',
    `😀|grinning face|smile happy joy grin smiley
😃|grinning face with big eyes|happy joy haha smile funny
😄|grinning face with smiling eyes|happy joy funny haha laugh
😁|beaming face with smiling eyes|happy smile joy kawaii eye
😆|grinning squinting face|happy joy lol satisfied haha
😅|grinning face with sweat|hot happy laugh smile relief
🤣|rolling on the floor laughing|face lol haha rofl laugh
😂|face with tears of joy|cry weep happy happytears haha
🙂|slightly smiling face|smile fine happy this
🙃|upside-down face|flipped silly smile sarcasm
🫠|melting face|hot heat disappear dissolve dread
😉|winking face|happy mischievous secret smile eye
😊|smiling face with smiling eyes|smile happy flushed crush embarrassed
😇|smiling face with halo|angel heaven innocent fairy fantasy
🥰|smiling face with hearts|love like affection valentines infatuation
😍|smiling face with heart-eyes|love like affection valentines infatuation
🤩|star-struck|face smile starry eyes grinning
😘|face blowing a kiss|love like affection valentines infatuation
😗|kissing face|love like valentines infatuation kiss
☺️|smiling face|blush massage happiness happy outlined
😚|kissing face with closed eyes|love like affection valentines infatuation
😙|kissing face with smiling eyes|affection valentines infatuation kiss eye
🥲|smiling face with tear|sad cry pretend grateful happy
😋|face savoring food|happy joy tongue smile silly
😛|face with tongue|prank childish playful mischievous smile
😜|winking face with tongue|prank childish playful mischievous smile
🤪|zany face|goofy crazy excited eye eyes
😝|squinting face with tongue|prank playful mischievous smile closed
🤑|money-mouth face|rich dollar eyes sign
🤗|smiling face with open hands|hugging smile hug hugs
🤭|face with hand over mouth|whoops shock surprise blushing covering
🫢|face with open eyes and hand over mouth|silence secret shock surprise amazement
🫣|face with peeking eye|scared frightening embarrassing shy captivated
🤫|shushing face|quiet shhh closed covering finger
🤔|thinking face|hmmm think consider chin shade
🫡|saluting face|respect salute sunny troops yes
🤐|zipper-mouth face|sealed secret hush lips silence
🤨|face with raised eyebrow|distrust scepticism disapproval disbelief surprise
😐|neutral face|indifference meh deadpan faced mouth
😑|expressionless face|indifferent meh deadpan inexpressive mouth
😶|face without mouth|blank mouthless mute quiet silence
🫥|dotted line face|invisible lonely isolation depression depressed
😶‍🌫️|face in clouds|shower steam dream absentminded brain
😏|smirking face|smile mean prank smug sarcasm
😒|unamused face|indifference bored straight serious sarcasm
🙄|face with rolling eyes|eyeroll frustrated eye roll
😬|grimacing face|grimace teeth awkward eek nervous
😮‍💨|face exhaling|relieve relief tired sigh exhale
🤥|lying face|lie pinocchio liar long nose
🫨|shaking face|dizzy shock blurry earthquake
😌|relieved face|relaxed phew massage happiness content
😔|pensive face|sad depressed upset dejected sadface
😪|sleepy face|tired rest nap bubble side
🤤|drooling face|drool
😴|sleeping face|tired sleepy night zzz sleep
😷|face with medical mask|sick ill disease covid cold
🤒|face with thermometer|sick temperature cold fever covid
🤕|face with head-bandage|injured clumsy hurt bandaged injury
🤢|nauseated face|vomit gross green sick throw
🤮|face vomiting|sick barf ill mouth open
🤧|sneezing face|gesundheit sneeze sick allergy achoo
🥵|hot face|feverish heat red sweating overheated
🥶|cold face|blue freezing frozen frostbite icicles
🥴|woozy face|dizzy intoxicated tipsy wavy drunk
😵|face with crossed-out eyes|dizzy spent unconscious xox cross
😵‍💫|face with spiral eyes|sick ill confused nauseous nausea
🤯|exploding head|face shocked mind blown blowing
🤠|cowboy hat face|cowgirl
🥳|partying face|celebration woohoo birthday hat horn
🥸|disguised face|pretent brows glasses moustache disguise
😎|smiling face with sunglasses|cool smile summer beach sunglass
🤓|nerd face|nerdy geek dork glasses smiling
🧐|face with monocle|stuffy wealthy rich exploration inspection
😕|confused face|indifference huh weird hmmm meh
🫤|face with diagonal mouth|skeptic confuse frustrated indifferent confused
😟|worried face|concern nervous sad sadface
🙁|slightly frowning face|disappointed sad upset frown unhappy
☹️|frowning face|sad upset frown megafrown unhappy
😮|face with open mouth|surprise impressed wow whoa surprised
😯|hushed face|woo shh silence speechless stunned
😲|astonished face|xox surprised poisoned amazed gasp
😳|flushed face|blush shy flattered blushing dazed
🥺|pleading face|begging mercy cry tears sad
🥹|face holding back tears|touched gratitude cry angry proud
😦|frowning face with open mouth|what frown yawning
😧|anguished face|stunned nervous pained
😨|fearful face|scared terrified nervous fear oops
😰|anxious face with sweat|nervous blue cold mouth open
😥|sad but relieved face|phew sweat nervous disappointed eyebrow
😢|crying face|tears sad depressed upset cry
😭|loudly crying face|sobbing cry tears sad upset
😱|face screaming in fear|munch scared omg alone fearful
😖|confounded face|confused sick unwell oops mouth
😣|persevering face|sick upset oops eyes helpless
😞|disappointed face|sad upset depressed sadface
😓|downcast face with sweat|hot sad tired exercise cold
😩|weary face|tired sleepy sad frustrated upset
😫|tired face|sick whine upset frustrated distraught
🥱|yawning face|tired sleepy bored yawn
😤|face with steam from nose|gas phew proud pride triumph
😡|enraged face|pouting angry mad hate despise
😠|angry face|mad annoyed frustrated anger grumpy
🤬|face with symbols on mouth|swearing cursing cussing profanity expletive
😈|smiling face with horns|devil evil fairy fantasy happy
👿|angry face with horns|devil demon evil fairy fantasy
💀|skull|dead skeleton creepy death body
☠️|skull and crossbones|poison danger deadly scary death
💩|pile of poo|hankey shitface fail turd shit
🤡|clown face|mock
👹|ogre|monster red mask halloween scary
👺|goblin|red evil mask monster scary
👻|ghost|halloween spooky scary creature disappear
👽|alien|ufo paul weird outer space
👾|alien monster|game arcade play creature extraterrestrial
🤖|robot|computer machine bot face monster
😺|grinning cat|animal cats happy smile face
😸|grinning cat with smiling eyes|animal cats smile eye face
😹|cat with tears of joy|animal cats haha happy face
😻|smiling cat with heart-eyes|animal love like affection cats
😼|cat with wry smile|animal cats smirk face ironic
😽|kissing cat|animal cats kiss closed eye
🙀|weary cat|animal cats munch scared scream
😿|crying cat|animal tears weep sad cats
😾|pouting cat|animal cats face grumpy
🙈|see-no-evil monkey|animal nature haha blind covering
🙉|hear-no-evil monkey|animal nature covering deaf ears
🙊|speak-no-evil monkey|animal nature omg covering face
💌|love letter|email like affection envelope valentines
💘|heart with arrow|love like affection valentines cupid
💝|heart with ribbon|love valentines box chocolate chocolates
💖|sparkling heart|love like affection valentines excited
💗|growing heart|like love affection valentines pink
💓|beating heart|love like affection valentines pink
💞|revolving hearts|love like affection valentines heart
💕|two hearts|love like affection valentines heart
💟|heart decoration|love like
❣️|heart exclamation|decoration love above dot heavy
💔|broken heart|sad sorry break heartbreak breaking
❤️‍🔥|heart on fire|passionate enthusiastic burn love lust
❤️‍🩹|mending heart|broken bandage wounded bandaged healing
❤️|red heart|love like valentines black heavy
🩷|pink heart|valentines
🧡|orange heart|love like affection valentines
💛|yellow heart|love like affection valentines gold
💚|green heart|love like affection valentines nct
💙|blue heart|love like affection valentines brand
🩵|light blue heart|ice baby
💜|purple heart|love like affection valentines bts
🤎|brown heart|coffee
🖤|black heart|evil dark wicked
🩶|grey heart|silver monochrome
🤍|white heart|pure
💋|kiss mark|face lips love like affection
💯|hundred points|score perfect numbers century exam
💢|anger symbol|angry mad comic pop sign
💥|collision|bomb explode explosion blown bang
💫|dizzy|star sparkle shoot magic circle
💦|sweat droplets|water drip oops comic drops
💨|dashing away|wind air fast shoo fart
🕳️|hole|embarrassing
💬|speech balloon|bubble words message talk chatting
👁️‍🗨️|eye in speech bubble|info witness
🗨️|left speech bubble|words message talk chatting dialog
🗯️|right anger bubble|caption speech thinking mad angry
💭|thought balloon|bubble cloud speech thinking dream
💤|ZZZ|sleepy tired dream bedtime boring`,
  ],
  [
    'people',
    'People',
    '👋',
    `*👋|waving hand|wave hands gesture goodbye solong
*🤚|raised back of hand|fingers backhand body
*🖐️|hand with fingers splayed|palm body finger five raised
*✋|raised hand|fingers stop highfive palm ban
*🖖|vulcan salute|hand fingers spock star trek
*🫱|rightwards hand|palm offer right rightward
*🫲|leftwards hand|palm offer left leftward
*🫳|palm down hand|drop dismiss shoo
*🫴|palm up hand|lift offer demand beckon catch
*🫷|leftwards pushing hand|highfive pressing stop
*🫸|rightwards pushing hand|highfive pressing stop
*👌|OK hand|fingers limbs perfect okay body
*🤌|pinched fingers|size tiny small che finger
*🤏|pinching hand|tiny small size amount body
*✌️|victory hand|fingers ohyeah peace two air
*🤞|crossed fingers|good lucky body cross finger
*🫰|hand with index finger and thumb crossed|heart love money expensive snap
*🤟|love-you gesture|hand fingers body ily sign
*🤘|sign of the horns|hand fingers evil eye rock
*🤙|call me hand|hands gesture shaka body phone
*👈|backhand index pointing left|direction fingers hand body finger
*👉|backhand index pointing right|fingers hand direction body finger
*👆|backhand index pointing up|fingers hand direction body finger
*🖕|middle finger|hand fingers rude flipping bird
*👇|backhand index pointing down|fingers hand direction body finger
*☝️|index pointing up|hand fingers direction body finger
*🫵|index pointing at the viewer|you recruit point
*👍|thumbs up|thumbsup yes awesome good agree
*👎|thumbs down|thumbsdown dislike hand bad body
*✊|raised fist|fingers hand grasp body clenched
*👊|oncoming fist|angry violence hit attack hand
*🤛|left-facing fist|hand fistbump body bump leftwards
*🤜|right-facing fist|hand fistbump body bump rightwards
*👏|clapping hands|praise applause congrats yay body
*🙌|raising hands|gesture hooray yea celebration air
*🫶|heart hands|love appreciation support
*👐|open hands|fingers butterfly body hand hug
*🤲|palms up together|hands gesture cupped prayer body
*🤝|handshake|agreement shake deal hand hands
*🙏|folded hands|please hope wish namaste highfive
*✍️|writing hand|lower left ballpoint pen stationery
*💅|nail polish|care beauty manicure finger fashion
*🤳|selfie|camera phone arm hand
*💪|flexed biceps|arm flex hand summer strong
🦾|mechanical arm|accessibility body prosthetic
🦿|mechanical leg|accessibility body prosthetic
*🦵|leg|kick limb body
*🦶|foot|kick stomp body
*👂|ear|face hear sound listen body
*🦻|ear with hearing aid|accessibility body hard
*👃|nose|smell sniff body smelling sniffing
🧠|brain|smart intelligent body organ
🫀|anatomical heart|health heartbeat cardiology organ pulse
🫁|lungs|breathe breath exhalation inhalation organ
🦷|tooth|teeth dentist body
🦴|bone|skeleton body
👀|eyes|look watch stalk peek see
👁️|eye|face look see watch stare
👅|tongue|mouth playful body out taste
👄|mouth|kiss body kissing lips
🫦|biting lip|flirt sexy pain worry anxious
*👶|baby|child boy girl toddler newborn
*🧒|child|young boy gender girl inclusive
*👦|boy|man male guy teenager child
*👧|girl|female woman teenager child maiden
*🧑|person|adult female gender inclusive male
*👱|person blond hair|hairstyle blonde haired man
*👨|man|mustache father dad guy classy
*🧔|person beard|man bewhiskered bearded
*👩|woman|female girls lady adult women
*🧑‍🦰|person red hair|hairstyle adult gender haired unspecified
*🧑‍🦱|person curly hair|hairstyle adult gender haired unspecified
*🧑‍🦳|person white hair|elder old adult gender haired
*🧑‍🦲|person bald|hairless adult gender hair unspecified
*🧓|older person|human elder senior adult female
*👴|old man|human male men elder senior
*👵|old woman|human female women lady elder
*🙍|person frowning|worried frown gesture sad woman
*🙎|person pouting|upset blank face fed gesture
*🙅|person gesturing NO|decline arms deal denied face
*🙆|person gesturing OK|agree ballerina face gesture hand
*💁|person tipping hand|information attendant bellhop concierge desk
*🙋|person raising hand|question answering gesture happy one
*🧏|deaf person|accessibility ear hear
*🧏‍♂️|deaf man|accessibility male men
*🧏‍♀️|deaf woman|accessibility female women
*🙇|person bowing|respectiful apology bow boy cute
*🤦|person facepalming|disappointed disbelief exasperation face facepalm
*🤷|person shrugging|regardless doubt ignorance indifference shrug
*🧑‍⚕️|health worker|hospital dentist doctor healthcare nurse
*🧑‍🎓|student|learn education graduate pupil school
*🧑‍🏫|teacher|professor education educator instructor
*🧑‍⚖️|judge|law court justice scales
*🧑‍🌾|farmer|crops farm farming gardener rancher
*🧑‍🍳|cook|food kitchen culinary chef cooking
*🧑‍🔧|mechanic|worker technician electrician person plumber
*🧑‍🏭|factory worker|labor assembly industrial welder
*🧑‍💼|office worker|business accountant adviser analyst architect
*🧑‍🔬|scientist|chemistry biologist chemist engineer lab
*🧑‍💻|technologist|computer coder engineer laptop software
*🧑‍🎤|singer|song artist performer actor entertainer
*🧑‍🎨|artist|painting draw creativity art paint
*🧑‍✈️|pilot|fly plane airplane aviation aviator
*🧑‍🚀|astronaut|outerspace moon planets rocket space
*🧑‍🚒|firefighter|fire firetruck
*👮|police officer|cop law policeman policewoman
*🕵️|detective|human spy eye private sleuth
*💂|guard|protect british guardsman
*🥷|ninja|ninjutsu skills japanese fighter hidden
*👷|construction worker|labor build builder face hard
*🫅|person with crown|royalty power monarch noble regal
*🤴|prince|boy man male crown royal
*👸|princess|girl woman female blond crown
*👳|person wearing turban|headdress arab man muslim sikh
*👲|person with skullcap|man male boy chinese asian
*🧕|woman with headscarf|female hijab mantilla tichel
*🤵|person in tuxedo|man couple marriage wedding groom
*👰|person with veil|bride couple marriage wedding woman
*🤰|pregnant woman|baby female pregnancy women
*🫃|pregnant man|baby belly bloated full
*🫄|pregnant person|baby belly bloated full
*🤱|breast-feeding|nursing baby breastfeeding child female
*🧑‍🍼|person feeding baby|birth food bottle child infant
*👼|baby angel|heaven wings halo cherub cupid
*🎅|Santa Claus|festival man male xmas father
*🤶|Mrs. Claus|woman female xmas mother christmas
*🧑‍🎄|Mx Claus|christmas activity celebration santa
*🦸|superhero|marvel fantasy good hero heroine
*🦹|supervillain|marvel bad criminal evil fantasy
*🧙|mage|magic fantasy sorcerer sorceress witch
*🧚|fairy|wings magical fantasy oberon puck
*🧛|vampire|blood twilight dracula fantasy undead
*🧜|merperson|sea fantasy merboy mergirl mermaid
*🧜‍♂️|merman|man male triton fantasy men
*🧜‍♀️|mermaid|woman female merwoman ariel fantasy
*🧝|elf|magical ears fantasy legolas pointed
🧞|genie|magical wishes djinn djinni fantasy
🧟|zombie|dead fantasy undead walking
🧌|troll|mystical monster fairy fantasy tale
*💆|person getting massage|relax face head massaging salon
*💇|person getting haircut|hairstyle barber beauty cutting hair
*🚶|person walking|move hike pedestrian walk walker
*🧍|person standing|still stand
*🧎|person kneeling|pray respectful kneel
*🧑‍🦯|person with white cane|probing blind accessibility
*🧑‍🦼|person in motorized wheelchair|disability accessibility
*🧑‍🦽|person in manual wheelchair|disability accessibility
*🏃|person running|move exercise jogging marathon run
*💃|woman dancing|female girl fun dance dancer
*🕺|man dancing|male boy fun dancer dance
*🕴️|person in suit levitating|man business levitate hover jump
*👯|people with bunny ears|perform costume dancer dancing ear
*👯‍♂️|men with bunny ears|male boys dancer dancing ear
*👯‍♀️|women with bunny ears|female girls dancer dancing ear
*🧖|person in steamy room|relax spa hamam sauna steam
*🧗|person climbing|sport bouldering climber rock
🤺|person fencing|sports sword fencer
*🏇|horse racing|animal betting competition gambling luck
⛷️|skier|sports winter snow ski
*🏂|snowboarder|sports winter ski snow snowboard
*🏌️|person golfing|sports business ball club golf
*🏄|person surfing|sport sea surf surfer
*🚣|person rowing boat|sport move paddles rowboat vehicle
*🏊|person swimming|sport pool swim swimmer
*⛹️|person bouncing ball|sports human basketball player
*🏋️|person lifting weights|sports training exercise bodybuilder gym
*🚴|person biking|bicycle bike cyclist sport move
*🚵|person mountain biking|bicycle bike cyclist sport move
*🤸|person cartwheeling|sport gymnastic cartwheel doing gymnast
*🤼|people wrestling|sport wrestle wrestler wrestlers
*🤼‍♂️|men wrestling|sports wrestlers male man wrestle
*🤼‍♀️|women wrestling|sports wrestlers female woman wrestle
*🤽|person playing water polo|sport
*🤾|person playing handball|sport ball
*🤹|person juggling|performance balance juggle juggler multitask
*🧘|person in lotus position|meditate meditation serenity yoga
*🛀|person taking bath|clean shower bathroom bathing bathtub
*🛌|person in bed|rest accommodation hotel sleep sleeping
*👭|women holding hands|pair friendship couple love like
*👫|woman and man holding hands|pair people human love date
*👬|men holding hands|pair couple love like bromance
*💏|kiss|pair valentines love like dating
*💑|couple with heart|pair love like affection human
👨‍👦|family man, boy|home parent people human child
👨‍👧|family man, girl|home parent people human child
👩‍👦|family woman, boy|home parent people human child
👩‍👧|family woman, girl|home parent people human child
🗣️|speaking head|user person human sing say
👤|bust in silhouette|user person human shadow
👥|busts in silhouette|user person human group team
🫂|people hugging|care goodbye hello hug thanks
👪|family|home parents child mom dad
👣|footprints|feet tracking walking beach body`,
  ],
  [
    'nature',
    'Nature',
    '🌿',
    `🐵|monkey face|animal nature circus head
🐒|monkey|animal nature banana circus cheeky
🦍|gorilla|animal nature circus
🦧|orangutan|animal ape
🐶|dog face|animal friend nature woof puppy
🐕|dog|animal nature friend doge pet
🦮|guide dog|animal blind accessibility eye seeing
🐕‍🦺|service dog|blind animal accessibility assistance
🐩|poodle|dog animal 101 nature pet
🐺|wolf|animal nature wild face
🦊|fox|animal nature face
🦝|raccoon|animal nature curious face sly
🐱|cat face|animal meow nature pet kitten
🐈|cat|animal meow pet cats cat2
🐈‍⬛|black cat|superstition luck halloween pet unlucky
🦁|lion|animal nature face leo zodiac
🐯|tiger face|animal cat danger wild nature
🐅|tiger|animal nature roar bengal tiger2
🐆|leopard|animal nature african jaguar
🐴|horse face|animal brown nature head
🫎|moose|canada sweden sven cool
🫏|donkey|eeyore mule
🐎|horse|animal gamble luck equestrian galloping
🦄|unicorn|animal nature mystical face
🦓|zebra|animal nature stripes safari face
🦌|deer|animal nature horns venison buck
🦬|bison|buffalo herd wisent
🐮|cow face|beef animal nature moo milk
🐂|ox|animal cow beef bull bullock
🐃|water buffalo|animal nature cow domestic
🐄|cow|beef animal nature moo milk
🐷|pig face|animal oink nature head
🐖|pig|animal nature hog pig2 sow
🐗|boar|animal nature pig warthog wild
🐽|pig nose|animal oink face snout
🐏|ram|animal sheep nature aries male
🐑|ewe|animal nature wool shipit female
🐐|goat|animal nature capricorn zodiac
🐪|camel|animal hot desert hump arabian
🐫|two-hump camel|animal nature hot desert asian
🦙|llama|animal nature alpaca guanaco wool
🦒|giraffe|animal nature spots safari face
🐘|elephant|animal nature nose circus
🦣|mammoth|elephant tusks extinct extinction large
🦏|rhinoceros|animal nature horn rhino
🦛|hippopotamus|animal nature hippo
🐭|mouse face|animal nature cheese wedge rodent
🐁|mouse|animal nature rodent dormouse mice
🐀|rat|animal mouse rodent
🐹|hamster|animal nature face pet
🐰|rabbit face|animal nature pet spring magic
🐇|rabbit|animal nature pet magic spring
🐿️|chipmunk|animal nature rodent squirrel
🦫|beaver|animal rodent dam
🦔|hedgehog|animal nature spiny face
🦇|bat|animal nature blind vampire batman
🐻|bear|animal nature wild face teddy
🐻‍❄️|polar bear|animal arctic face white
🐨|koala|animal nature bear face marsupial
🐼|panda|animal nature face
🦥|sloth|animal lazy slow
🦦|otter|animal fishing playful
🦨|skunk|animal smelly stink
🦘|kangaroo|animal nature australia joey hop
🦡|badger|animal nature honey pester
🐾|paw prints|animal tracking footprints dog cat
🦃|turkey|animal bird thanksgiving wild
🐔|chicken|animal cluck nature bird hen
🐓|rooster|animal nature chicken bird cock
🐣|hatching chick|animal chicken egg born baby
🐤|baby chick|animal chicken bird yellow
🐥|front-facing baby chick|animal chicken bird hatched standing
🐦|bird|animal nature fly tweet spring
🐧|penguin|animal nature bird
🕊️|dove|animal bird fly peace
🦅|eagle|animal nature bird bald
🦆|duck|animal nature bird mallard
🦢|swan|animal nature bird cygnet duckling
🦉|owl|animal nature bird hoot wise
🦤|dodo|animal bird extinct extinction large
🪶|feather|bird fly flight light plumage
🦩|flamingo|animal flamboyant tropical
🦚|peacock|animal nature peahen bird ostentatious
🦜|parrot|animal nature bird pirate talk
🪽|wing|angel birds flying fly
🐦‍⬛|black bird|crow
🪿|goose|silly jemima goosebumps honk
🐸|frog|animal nature croak toad face
🐊|crocodile|animal nature reptile lizard alligator
🐢|turtle|animal slow nature tortoise terrapin
🦎|lizard|animal nature reptile gecko
🐍|snake|animal evil nature hiss python
🐲|dragon face|animal myth nature chinese green
🐉|dragon|animal myth nature chinese green
🦕|sauropod|animal nature dinosaur brachiosaurus brontosaurus
🦖|T-Rex|animal nature dinosaur tyrannosaurus extinct
🐳|spouting whale|animal nature sea ocean cute
🐋|whale|animal nature sea ocean whale2
🐬|dolphin|animal nature fish sea ocean
🦭|seal|animal creature sea lion
🐟|fish|animal food nature freshwater pisces
🐠|tropical fish|animal swim ocean beach nemo
🐡|blowfish|animal nature food sea ocean
🦈|shark|animal nature fish sea ocean
🐙|octopus|animal creature ocean sea nature
🐚|spiral shell|nature sea beach seashell
🪸|coral|ocean sea reef
🪼|jellyfish|sting tentacles
🦀|crab|animal crustacean cancer zodiac
🦞|lobster|animal nature bisque claws seafood
🦐|shrimp|animal ocean nature seafood food
🦑|squid|animal nature ocean sea food
🦪|oyster|food diving pearl
🐌|snail|slow animal shell garden slug
🦋|butterfly|animal insect nature caterpillar pretty
🐛|bug|animal insect nature worm caterpillar
🐜|ant|animal insect nature bug
🐝|honeybee|animal insect nature bug spring
🪲|beetle|insect bug
🐞|lady beetle|animal insect nature ladybug bug
🦗|cricket|animal chirp grasshopper insect orthoptera
🪳|cockroach|insect pests pest roach
🕷️|spider|animal arachnid insect
🕸️|spider web|animal insect arachnid silk cobweb
🦂|scorpion|animal arachnid scorpio scorpius zodiac
🦟|mosquito|animal nature insect malaria disease
🪰|fly|insect disease maggot pest rotting
🪱|worm|animal annelid earthworm parasite
🦠|microbe|amoeba bacteria germs virus covid
💐|bouquet|flowers nature spring flower plant
🌸|cherry blossom|nature plant spring flower pink
💮|white flower|japanese spring blossom cherry doily
🪷|lotus|flower calm meditation buddhism hinduism
🏵️|rosette|flower decoration military plant
🌹|rose|flowers valentines love spring flower
🥀|wilted flower|plant nature rose dead drooping
🌺|hibiscus|plant vegetable flowers beach flower
🌻|sunflower|nature plant fall flower sun
🌼|blossom|nature flowers yellow daisy flower
🌷|tulip|flowers plant nature summer spring
🪻|hyacinth|flower lavender
🌱|seedling|plant nature grass lawn spring
🪴|potted plant|greenery house boring grow houseplant
🌲|evergreen tree|plant nature fir pine wood
🌳|deciduous tree|plant nature rounded shedding wood
🌴|palm tree|plant vegetable nature summer beach
🌵|cactus|vegetable plant nature desert
🌾|sheaf of rice|nature plant crop ear farming
🌿|herb|vegetable plant medicine weed grass
☘️|shamrock|vegetable plant nature irish clover
🍀|four leaf clover|vegetable plant nature lucky irish
🍁|maple leaf|nature plant vegetable fall canada
🍂|fallen leaf|nature plant vegetable leaves autumn
🍃|leaf fluttering in wind|nature plant tree vegetable grass
🪹|empty nest|bird nesting
🪺|nest with eggs|bird nesting
🍄|mushroom|plant vegetable fungus shroom toadstool`,
  ],
  [
    'food',
    'Food',
    '🍊',
    `🍇|grapes|fruit food wine grape plant
🍈|melon|fruit nature food cantaloupe honeydew
🍉|watermelon|fruit food picnic summer plant
🍊|tangerine|food fruit nature orange mandarin
🍋|lemon|fruit nature citrus lemonade plant
🍌|banana|fruit food monkey plant plantain
🍍|pineapple|fruit nature food plant
🥭|mango|fruit food tropical
🍎|red apple|fruit mac school delicious plant
🍏|green apple|fruit nature delicious golden granny
🍐|pear|fruit nature food plant
🍑|peach|fruit nature food bottom butt
🍒|cherries|food fruit berries cherry plant
🍓|strawberry|fruit food nature berry plant
🫐|blueberries|fruit berry bilberry blue blueberry
🥝|kiwi fruit|food chinese gooseberry kiwifruit
🍅|tomato|fruit vegetable nature food plant
🫒|olive|fruit food olives
🥥|coconut|fruit nature food palm cocoanut
🥑|avocado|fruit food
🍆|eggplant|vegetable nature food aubergine phallic
🥔|potato|food tuber vegatable starch baked
🥕|carrot|vegetable food orange
🌽|ear of corn|food vegetable plant cob maize
🌶️|hot pepper|food spicy chilli chili plant
🫑|bell pepper|fruit plant capsicum vegetable
🥒|cucumber|fruit food pickle gherkin vegetable
🥬|leafy green|food vegetable plant bok choy
🥦|broccoli|fruit food vegetable cabbage wild
🧄|garlic|food spice cook flavoring plant
🧅|onion|cook food spice flavoring plant
🥜|peanuts|food nut nuts peanut vegetable
🫘|beans|food kidney legume
🌰|chestnut|food squirrel acorn nut plant
🫚|ginger root|spice yellow cooking gingerbread
🫛|pea pod|cozy green
🍞|bread|food wheat breakfast toast loaf
🥐|croissant|food bread french breakfast crescent
🥖|baguette bread|food french france bakery
🫓|flatbread|flour food bakery arepa bread
🥨|pretzel|food bread twisted germany bakery
🥯|bagel|food bread bakery schmear jewish
🥞|pancakes|food breakfast flapjacks hotcakes brunch
🧇|waffle|food breakfast brunch indecisive iron
🧀|cheese wedge|food chadder swiss
🍖|meat on bone|good food drumstick barbecue bbq
🍗|poultry leg|food meat drumstick bird chicken
🥩|cut of meat|food cow chop lambchop porkchop
🥓|bacon|food breakfast pork pig meat
🍔|hamburger|meat fast food beef cheeseburger
🍟|french fries|chips snack fast food potato
🍕|pizza|food party italy cheese pepperoni
🌭|hot dog|food frankfurter america hotdog redhot
🥪|sandwich|food lunch bread toast bakery
🌮|taco|food mexican
🌯|burrito|food mexican wrap
🫔|tamale|food masa mexican tamal wrapped
🥙|stuffed flatbread|food gyro mediterranean doner falafel
🧆|falafel|food mediterranean chickpea falfel meatball
🥚|egg|food chicken breakfast easter
🍳|cooking|food breakfast kitchen egg skillet
🥘|shallow pan of food|cooking casserole paella skillet curry
🍲|pot of food|meat soup hot bowl stew
🫕|fondue|cheese pot food chocolate melted
🥣|bowl with spoon|food breakfast cereal oatmeal porridge
🥗|green salad|food healthy lettuce vegetable
🍿|popcorn|food movie theater films snack
🧈|butter|food cook dairy
🧂|salt|condiment shaker
🥫|canned food|soup tomatoes can preserve tin
🍱|bento box|food japanese lunch assets
🍘|rice cracker|food japanese snack senbei
🍙|rice ball|food japanese onigiri omusubi
🍚|cooked rice|food asian boiled bowl steamed
🍛|curry rice|food spicy hot indian
🍜|steaming bowl|food japanese noodle chopsticks ramen
🍝|spaghetti|food italian pasta noodle
🍠|roasted sweet potato|food nature plant goguma yam
🍢|oden|skewer food japanese kebab seafood
🍣|sushi|food fish japanese rice sashimi
🍤|fried shrimp|food animal appetizer summer prawn
🍥|fish cake with swirl|food japan sea beach narutomaki
🥮|moon cake|food autumn dessert festival mooncake
🍡|dango|food dessert sweet japanese barbecue
🥟|dumpling|food empanada pierogi potsticker gyoza
🥠|fortune cookie|food prophecy dessert
🥡|takeout box|food leftovers chinese container out
🍦|soft ice cream|food hot dessert summer icecream
🍧|shaved ice|hot dessert summer cone snow
🍨|ice cream|food hot dessert bowl sweet
🍩|doughnut|food dessert snack sweet donut
🍪|cookie|food snack oreo chocolate sweet
🎂|birthday cake|food dessert candles celebration party
🍰|shortcake|food dessert cake pastry piece
🧁|cupcake|food dessert bakery sweet cake
🥧|pie|food dessert pastry filling sweet
🍫|chocolate bar|food snack dessert sweet candy
🍬|candy|snack dessert sweet lolly
🍭|lollipop|food snack candy sweet dessert
🍮|custard|dessert food pudding flan caramel
🍯|honey pot|bees sweet kitchen honeypot
🍼|baby bottle|food container milk drink feeding
🥛|glass of milk|beverage drink cow
☕|hot beverage|caffeine latte espresso coffee mug
🫖|teapot|drink hot kettle pot tea
🍵|teacup without handle|drink bowl breakfast green british
🍶|sake|wine drink drunk beverage japanese
🍾|bottle with popping cork|drink wine celebration bar bubbly
🍷|wine glass|drink beverage drunk alcohol booze
🍸|cocktail glass|drink drunk alcohol beverage booze
🍹|tropical drink|beverage cocktail summer beach alcohol
🍺|beer mug|relax beverage drink drunk party
🍻|clinking beer mugs|relax beverage drink drunk party
🥂|clinking glasses|beverage drink party alcohol celebrate
🥃|tumbler glass|drink beverage drunk alcohol liquor
🫗|pouring liquid|cup water drink empty glass
🥤|cup with straw|drink soda juice malt milkshake
🧋|bubble tea|taiwan boba milk straw momi
🧃|beverage box|drink juice straw sweet
🧉|mate|drink tea beverage bombilla yerba
🧊|ice|water cold cube iceberg
🥢|chopsticks|food hashi jeotgarak kuaizi
🍽️|fork and knife with plate|food eat meal lunch dinner
🍴|fork and knife|cutlery kitchen cooking silverware tableware
🥄|spoon|cutlery kitchen tableware
🔪|kitchen knife|blade cutlery weapon butchers chop
🫙|jar|container sauce condiment empty store
🏺|amphora|vase jar aquarius cooking drink`,
  ],
  [
    'travel',
    'Travel',
    '🚲',
    `🌍|globe showing Europe-Africa|world earth international planet
🌎|globe showing Americas|world usa earth international planet
🌏|globe showing Asia-Australia|world east earth international planet
🌐|globe with meridians|earth international world internet interweb
🗺️|world map|location direction travel
🗾|map of Japan|nation country japanese asia silhouette
🧭|compass|magnetic navigation orienteering
🏔️|snow-capped mountain|photo nature environment winter cold
⛰️|mountain|photo nature environment
🌋|volcano|photo nature disaster eruption mountain
🗻|mount fuji|photo mountain nature japanese capped
🏕️|camping|photo outdoors tent campsite
🏖️|beach with umbrella|weather summer sunny sand mojito
🏜️|desert|photo warm saharah
🏝️|desert island|photo tropical mojito
🏞️|national park|photo environment nature
🏟️|stadium|photo place sports concert venue
🏛️|classical building|art culture history
🏗️|building construction|wip working progress crane architectural
🧱|brick|bricks clay construction mortar wall
🪨|rock|stone boulder construction heavy solid
🪵|wood|nature timber trunk construction log
🛖|hut|house structure roundhouse yurt
🏘️|houses|buildings photo building group house
🏚️|derelict house|abandon evict broken building abandoned
🏠|house|building home
🏡|house with garden|home plant nature building tree
🏢|office building|bureau work city high rise
🏣|Japanese post office|building envelope communication japan mark
🏤|post office|building email european
🏥|hospital|building health surgery doctor cross
🏦|bank|building money sales cash business
🏨|hotel|building accomodation checkin accommodation
🏩|love hotel|like affection dating building heart
🏪|convenience store|building shopping groceries corner hour
🏫|school|building student education learn teach
🏬|department store|building shopping mall center shops
🏭|factory|building industry pollution smoke industrial
🏯|Japanese castle|photo building fortress
🏰|castle|building royalty history european turrets
💒|wedding|love like affection couple marriage
🗼|Tokyo tower|photo japanese eiffel red
🗽|Statue of Liberty|american newyork new york
⛪|church|building religion christ christian cross
🕌|mosque|islam worship minaret domed muslim
🛕|hindu temple|religion
🕍|synagogue|judaism worship temple jewish jew
⛩️|shinto shrine|temple japan kyoto kami michi
🕋|kaaba|mecca mosque islam muslim religion
⛲|fountain|photo summer water fresh feature
⛺|tent|photo camping outdoors
🌁|foggy|photo mountain bridge city fog
🌃|night with stars|evening city downtown star starry
🏙️|cityscape|photo night life urban building
🌄|sunrise over mountains|view vacation photo morning mountain
🌅|sunrise|morning view vacation photo sun
🌆|cityscape at dusk|photo evening sky buildings building
🌇|sunset|photo good morning dawn building
🌉|bridge at night|photo sanfrancisco gate golden weather
♨️|hot springs|bath warm relax hotsprings onsen
🎠|carousel horse|photo carnival activity entertainment fairground
🛝|playground slide|fun park amusement play
🎡|ferris wheel|photo carnival londoneye activity amusement
🎢|roller coaster|carnival playground photo fun activity
💈|barber pole|hair salon style haircut hairdresser
🎪|circus tent|festival carnival party activity big
🚂|locomotive|transportation vehicle train engine railway
🚃|railway car|transportation vehicle carriage electric railcar
🚄|high-speed train|transportation vehicle bullettrain railway shinkansen
🚅|bullet train|transportation vehicle speed fast public
🚆|train|transportation vehicle diesel electric passenger
🚇|metro|transportation mrt underground tube subway
🚈|light rail|transportation vehicle railway
🚉|station|transportation vehicle public platform railway
🚊|tram|transportation vehicle trolleybus
🚝|monorail|transportation vehicle
🚞|mountain railway|transportation vehicle car funicular train
🚋|tram car|transportation vehicle carriage public travel
🚌|bus|car vehicle transportation school
🚍|oncoming bus|vehicle transportation front
🚎|trolleybus|bart transportation vehicle bus tram
🚐|minibus|vehicle car transportation bus minivan
🚑|ambulance|health 911 hospital vehicle
🚒|fire engine|transportation cars vehicle department truck
🚓|police car|vehicle cars transportation law legal
🚔|oncoming police car|vehicle law legal enforcement 911
🚕|taxi|uber vehicle cars transportation new
🚖|oncoming taxi|vehicle cars uber front taxicab
🚗|automobile|red transportation vehicle car side
🚘|oncoming automobile|car vehicle transportation front
🚙|sport utility vehicle|transportation blue campervan car motorhome
🛻|pickup truck|car transportation vehicle
🚚|delivery truck|cars transportation vehicle resources
🚛|articulated lorry|vehicle cars transportation express green
🚜|tractor|vehicle car farming agriculture farm
🏎️|racing car|sports race fast formula one
🏍️|motorcycle|race sports fast motorbike racing
🛵|motor scooter|vehicle vespa sasha bike cycle
🦽|manual wheelchair|accessibility
🦼|motorized wheelchair|accessibility
🛺|auto rickshaw|move transportation tuk
🚲|bicycle|bike sports exercise hipster push
🛴|kick scooter|vehicle razor
🛹|skateboard|board skate
🛼|roller skate|footwear sports derby inline
🚏|bus stop|transportation wait busstop
🛣️|motorway|road cupertino interstate highway
🛤️|railway track|train transportation
🛢️|oil drum|barrell
⛽|fuel pump|gas station petroleum diesel fuelpump
🛞|wheel|car transport circle tire turn
🚨|police car light|ambulance 911 emergency alert error
🚥|horizontal traffic light|transportation signal
🚦|vertical traffic light|transportation driving semaphore signal
🛑|stop sign|octagonal
🚧|construction|wip progress caution warning barrier
⚓|anchor|ship ferry sea boat admiralty
🛟|ring buoy|life saver preserver float rescue
⛵|sailboat|ship summer transportation water sailing
🛶|canoe|boat paddle water ship
🚤|speedboat|ship transportation vehicle summer boat
🛳️|passenger ship|yacht cruise ferry vehicle
⛴️|ferry|boat ship yacht passenger
🛥️|motor boat|ship motorboat vehicle
🚢|ship|transportation titanic deploy boat cruise
✈️|airplane|vehicle transportation flight fly aeroplane
🛩️|small airplane|flight transportation fly vehicle aeroplane
🛫|airplane departure|airport flight landing aeroplane departures
🛬|airplane arrival|airport flight boarding aeroplane arrivals
🪂|parachute|fly glide hang parasail skydive
💺|seat|sit airplane transport bus flight
🚁|helicopter|transportation vehicle fly
🚟|suspension railway|vehicle transportation
🚠|mountain cableway|transportation vehicle ski cable gondola
🚡|aerial tramway|transportation vehicle ski cable car
🛰️|satellite|communication gps orbit spaceflight nasa
🚀|rocket|launch ship staffmode nasa outer
🛸|flying saucer|transportation vehicle ufo alien extraterrestrial
🛎️|bellhop bell|service hotel
🧳|luggage|packing travel suitcase
⌛|hourglass done|time clock oldschool limit exam
⏳|hourglass not done|oldschool time countdown flowing sand
⌚|watch|time accessories apple clock timepiece
⏰|alarm clock|time wake morning
⏱️|stopwatch|time deadline clock
⏲️|timer clock|alarm
🕰️|mantelpiece clock|time
🕛|twelve o’clock|0000 1200 time noon midnight
🕧|twelve-thirty|0030 1230 time late early
🕐|one o’clock|100 1300 time late early
🕜|one-thirty|130 1330 time late early
🕑|two o’clock|200 1400 time late early
🕝|two-thirty|230 1430 time late early
🕒|three o’clock|300 1500 time late early
🕞|three-thirty|330 1530 time late early
🕓|four o’clock|400 1600 time late early
🕟|four-thirty|430 1630 time late early
🕔|five o’clock|500 1700 time late early
🕠|five-thirty|530 1730 time late early
🕕|six o’clock|600 1800 time late early
🕡|six-thirty|630 1830 time late early
🕖|seven o’clock|700 1900 time late early
🕢|seven-thirty|730 1930 time late early
🕗|eight o’clock|800 2000 time late early
🕣|eight-thirty|830 2030 time late early
🕘|nine o’clock|900 2100 time late early
🕤|nine-thirty|930 2130 time late early
🕙|ten o’clock|1000 2200 time late early
🕥|ten-thirty|1030 2230 time late early
🕚|eleven o’clock|1100 2300 time late early
🕦|eleven-thirty|1130 2330 time late early
🌑|new moon|nature twilight planet space night
🌒|waxing crescent moon|nature twilight planet space night
🌓|first quarter moon|nature twilight planet space night
🌔|waxing gibbous moon|nature night sky gray twilight
🌕|full moon|nature yellow twilight planet space
🌖|waning gibbous moon|nature twilight planet space night
🌗|last quarter moon|nature twilight planet space night
🌘|waning crescent moon|nature twilight planet space night
🌙|crescent moon|night sleep sky evening magic
🌚|new moon face|nature twilight planet space night
🌛|first quarter moon face|nature twilight planet space night
🌜|last quarter moon face|nature twilight planet space night
🌡️|thermometer|weather temperature hot cold
☀️|sun|weather nature brightness summer beach
🌝|full moon face|nature twilight planet space night
🌞|sun with face|nature morning sky bright smiley
🪐|ringed planet|outerspace planets saturn saturnine space
⭐|star|night yellow gold medium white
🌟|glowing star|night sparkle awesome good magic
🌠|shooting star|night photo activity falling meteoroid
🌌|milky way|photo space stars galaxy night
☁️|cloud|weather sky cloudy overcast
⛅|sun behind cloud|weather nature cloudy morning fall
⛈️|cloud with lightning and rain|weather thunder
🌤️|sun behind small cloud|weather white
🌥️|sun behind large cloud|weather white
🌦️|sun behind rain cloud|weather white
🌧️|cloud with rain|weather
🌨️|cloud with snow|weather cold
🌩️|cloud with lightning|weather thunder
🌪️|tornado|weather cyclone twister cloud whirlwind
🌫️|fog|weather cloud
🌬️|wind face|gust air blow blowing cloud
🌀|cyclone|weather swirl blue cloud vortex
🌈|rainbow|nature happy unicorn face photo
🌂|closed umbrella|weather rain drizzle clothing pink
☂️|umbrella|weather spring clothing open rain
☔|umbrella with rain drops|rainy weather spring clothing drop
⛱️|umbrella on ground|weather summer beach parasol rain
⚡|high voltage|thunder weather lightning bolt fast
❄️|snowflake|winter season cold weather christmas
☃️|snowman|winter season cold weather christmas
⛄|snowman without snow|winter season cold weather christmas
☄️|comet|space
🔥|fire|hot cook flame burn lit
💧|droplet|water drip faucet spring cold
🌊|water wave|sea nature tsunami disaster beach`,
  ],
  [
    'activities',
    'Activities',
    '⚽',
    `🎃|jack-o-lantern|halloween light pumpkin creepy fall
🎄|Christmas tree|festival vacation december xmas celebration
🎆|fireworks|photo festival carnival congratulations activity
🎇|sparkler|stars night shine activity celebration
🧨|firecracker|dynamite boom explode explosion explosive
✨|sparkles|stars shine shiny cool awesome
🎈|balloon|party celebration birthday circus activity
🎉|party popper|congratulations birthday magic circus celebration
🎊|confetti ball|festival party birthday circus activity
🎋|tanabata tree|plant nature branch summer bamboo
🎍|pine decoration|japanese plant nature vegetable panda
🎎|Japanese dolls|toy kimono activity celebration doll
🎏|carp streamer|fish japanese koinobori banner activity
🎐|wind chime|nature ding spring bell activity
🎑|moon viewing ceremony|photo japan asia tsukimi activity
🧧|red envelope|gift ang good lai luck
🎀|ribbon|decoration pink girl bowtie bow
🎁|wrapped gift|present birthday christmas xmas box
🎗️|reminder ribbon|sports cause support awareness celebration
🎟️|admission tickets|sports concert entrance entertainment ticket
🎫|ticket|event concert pass activity admission
🎖️|military medal|award winning army celebration decoration
🏆|trophy|win award contest place ftw
🏅|sports medal|award winning gold winner
🥇|1st place medal|award winning first gold
🥈|2nd place medal|award second silver
🥉|3rd place medal|award third bronze
⚽|soccer ball|sports football
⚾|baseball|sports balls ball softball
🥎|softball|sports balls ball game glove
🏀|basketball|sports balls nba ball hoop
🏐|volleyball|sports balls ball game
🏈|american football|sports balls nfl ball gridiron
🏉|rugby football|sports team ball league union
🎾|tennis|sports balls green ball racket
🥏|flying disc|sports frisbee ultimate game golf
🎳|bowling|sports fun play ball game
🏏|cricket game|sports ball bat field
🏑|field hockey|sports ball game stick
🏒|ice hockey|sports game puck stick
🥍|lacrosse|sports ball stick game goal
🏓|ping pong|sports pingpong ball bat game
🏸|badminton|sports birdie game racquet shuttlecock
🥊|boxing glove|sports fighting
🥋|martial arts uniform|judo karate taekwondo
🥅|goal net|sports catch
⛳|flag in hole|sports business summer golf
⛸️|ice skate|sports skating
🎣|fishing pole|food hobby summer entertainment fish
🤿|diving mask|sport ocean scuba snorkeling
🎽|running shirt|play pageant athletics marathon sash
🎿|skis|sports winter cold snow boot
🛷|sled|sleigh luge toboggan sledge
🥌|curling stone|sports game rock
🎯|bullseye|direct hit game play bar
🪀|yo-yo|toy fluctuate yoyo
🪁|kite|wind fly soar toy
🔫|water pistol|violence weapon revolver gun handgun
🎱|pool 8 ball|hobby game luck magic 8ball
🔮|crystal ball|disco party magic circus fortune
🪄|magic wand|supernature power witch wizard
🎮|video game|play console ps4 controller entertainment
🕹️|joystick|game play entertainment video
🎰|slot machine|bet gamble vegas fruit luck
🎲|game die|dice random tabletop play luck
🧩|puzzle piece|interlocking clue jigsaw
🧸|teddy bear|plush stuffed plaything toy
🪅|piñata|pinata mexico candy celebration party
🪩|mirror ball|disco dance party glitter
🪆|nesting dolls|matryoshka toy doll russia russian
♠️|spade suit|poker cards suits magic black
♥️|heart suit|poker cards magic suits black
♦️|diamond suit|poker cards magic suits black
♣️|club suit|poker cards magic suits black
♟️|chess pawn|expendable black dupe game piece
🃏|joker|poker cards game play magic
🀄|mahjong red dragon|game play chinese kanji tile
🎴|flower playing cards|game sunset red activity card
🎭|performing arts|acting theater drama activity art
🖼️|framed picture|photography art frame museum painting
🎨|artist palette|design paint draw colors activity
🧵|thread|needle sewing spool string crafts
🪡|sewing needle|stitches embroidery sutures tailoring
🧶|yarn|ball crochet knit crafts
🪢|knot|rope scout tangled tie twine`,
  ],
  [
    'objects',
    'Objects',
    '💡',
    `👓|glasses|fashion accessories eyesight nerdy dork
🕶️|sunglasses|face cool accessories dark eye
🥽|goggles|eyes protection safety clothing eye
🥼|lab coat|doctor experiment scientist chemist clothing
🦺|safety vest|protection emergency
👔|necktie|shirt suitup formal fashion cloth
👕|t-shirt|fashion cloth casual tee clothing
👖|jeans|fashion shopping clothing denim pants
🧣|scarf|neck winter clothes clothing
🧤|gloves|hands winter clothes clothing hand
🧥|coat|jacket clothing
🧦|socks|stockings clothes clothing pair stocking
👗|dress|clothes fashion shopping clothing gown
👘|kimono|dress fashion women female japanese
🥻|sari|dress clothing saree shari
🩱|one-piece swimsuit|fashion bathing clothing suit swim
🩲|briefs|clothing bathing brief suit swim
🩳|shorts|clothing bathing pants suit swim
👙|bikini|swimming female woman girl fashion
👚|woman’s clothes|fashion shopping bags female blouse
🪭|folding hand fan|flamenco hot sensu
👛|purse|fashion accessories money sales shopping
👜|handbag|fashion accessory accessories shopping bag
👝|clutch bag|accessories shopping clothing pouch small
🛍️|shopping bags|mall buy purchase bag hotel
🎒|backpack|student education bag activity rucksack
🩴|thong sandal|footwear summer beach flip flops
👞|man’s shoe|fashion male brown clothing dress
👟|running shoe|shoes sports sneakers athletic clothing
🥾|hiking boot|backpacking camping clothing
🥿|flat shoe|ballet slipper clothing
👠|high-heeled shoe|fashion shoes female pumps stiletto
👡|woman’s sandal|shoes fashion flip flops clothing
🩰|ballet shoes|dance clothing pointe shoe
👢|woman’s boot|shoes fashion boots clothing cowgirl
🪮|hair pick|afro comb
👑|crown|king kod leader royalty lord
👒|woman’s hat|fashion accessories female lady spring
🎩|top hat|magic gentleman classy circus activity
🎓|graduation cap|school college degree university hat
🧢|billed cap|baseball clothing hat
🪖|military helmet|army protection soldier warrior
⛑️|rescue worker’s helmet|construction build aid cross face
📿|prayer beads|dhikr religious clothing necklace religion
💄|lipstick|female girl fashion woman cosmetics
💍|ring|wedding propose marriage valentines diamond
💎|gem stone|blue ruby diamond jewelry gemstone
🔇|muted speaker|sound volume silence quiet cancellation
🔈|speaker low volume|sound silence broadcast soft
🔉|speaker medium volume|broadcast low one reduce sound
🔊|speaker high volume|noise noisy broadcast entertainment increase
📢|loudspeaker|volume sound address announcement bullhorn
📣|megaphone|sound speaker volume bullhorn cheering
📯|postal horn|instrument music bugle communication entertainment
🔔|bell|sound notification christmas xmas chime
🔕|bell with slash|sound volume mute quiet silent
🎼|musical score|treble clef compose activity entertainment
🎵|musical note|score tone sound activity beamed
🎶|musical notes|music score activity entertainment multiple
🎙️|studio microphone|sing recording artist talkshow mic
🎚️|level slider|scale music
🎛️|control knobs|dial music
🎤|microphone|sound music sing talkshow activity
🎧|headphone|music score gadgets activity earbud
📻|radio|communication music podcast program digital
🎷|saxophone|music instrument jazz blues activity
🎺|trumpet|music brass activity entertainment horn
🪗|accordion|music accordian box concertina squeeze
🎸|guitar|music instrument activity bass electric
🎹|musical keyboard|piano instrument compose activity entertainment
🎻|violin|music instrument orchestra symphony activity
🪕|banjo|music instructment activity entertainment instrument
🥁|drum|music instrument drumsticks snare
🪘|long drum|music beat conga djembe rhythm
🪇|maracas|music instrument percussion shaker
🪈|flute|bamboo music instrument pied piper
📱|mobile phone|technology apple gadgets dial cell
📲|mobile phone with arrow|iphone incoming call calling cell
☎️|telephone|technology communication dial black phone
📞|telephone receiver|technology communication dial call handset
📟|pager|bbcall oldschool 90s beeper bleeper
📠|fax machine|communication technology facsimile
🔋|battery|power energy sustain phone
🪫|low battery|drained dead electronic energy red
🔌|electric plug|charger power adaptor cable electricity
💻|laptop|technology screen display monitor computer
🖥️|desktop computer|technology computing screen imac
🖨️|printer|paper ink computer
⌨️|keyboard|technology computer type input text
🖱️|computer mouse|click button three
🖲️|trackball|technology trackpad computer
💽|computer disk|technology record data 90s entertainment
💾|floppy disk|oldschool technology save 90s 80s
💿|optical disk|technology dvd disc 90s compact
📀|dvd|disk disc computer entertainment optical
🧮|abacus|calculation count counting frame math
🎥|movie camera|film record activity cinema entertainment
🎞️|film frames|movie cinema entertainment strip
📽️|film projector|video tape record movie cinema
🎬|clapper board|movie film record activity clapboard
📺|television|technology program oldschool show entertainment
📷|camera|gadgets photography digital entertainment photo
📸|camera with flash|photography gadgets photo video snapshots
📹|video camera|film record camcorder entertainment
📼|videocassette|record video oldschool 90s 80s
🔍|magnifying glass tilted left|search zoom find detective icon
🔎|magnifying glass tilted right|search zoom find detective icon
🕯️|candle|fire wax light
💡|light bulb|electricity idea comic electric
🔦|flashlight|dark camping sight night electric
🏮|red paper lantern|light halloween spooky asian bar
🪔|diya lamp|lighting oil
📔|notebook with decorative cover|classroom notes record paper study
📕|closed book|read library knowledge textbook learn
📖|open book|read library knowledge literature learn
📗|green book|read library knowledge study textbook
📘|blue book|read library knowledge learn study
📙|orange book|read library knowledge textbook study
📚|books|literature library study book pile
📓|notebook|stationery record notes paper study
📒|ledger|notes paper binder book bound
📃|page with curl|documents office paper curled document
📜|scroll|documents ancient history paper degree
📄|page facing up|documents office paper information document
📰|newspaper|press headline communication news paper
🗞️|rolled-up newspaper|press headline delivery news paper
📑|bookmark tabs|favorite save order tidy mark
🔖|bookmark|favorite label save mark price
🏷️|label|sale tag
🪙|coin|money currency gold metal silver
💰|money bag|dollar payment coins sale cream
💴|yen banknote|money sales japanese dollar currency
💵|dollar banknote|money sales bill currency american
💶|euro banknote|money sales dollar currency bank
💷|pound banknote|british sterling money sales bills
💸|money with wings|dollar bills payment sale bank
💳|credit card|money sales dollar bill payment
🧾|receipt|accounting expenses bookkeeping evidence proof
💹|chart increasing with yen|graph presentation stats bank currency
✉️|envelope|letter postal inbox communication email
📧|e-mail|communication inbox email letter symbol
📨|incoming envelope|email inbox communication fast letter
📩|envelope with arrow|email communication above down downwards
📤|outbox tray|inbox email box communication letter
📥|inbox tray|email documents box communication letter
📦|package|mail gift cardboard box moving
📫|closed mailbox with raised flag|email inbox communication mail postbox
📪|closed mailbox with lowered flag|email communication inbox mail postbox
📬|open mailbox with raised flag|email inbox communication mail postbox
📭|open mailbox with lowered flag|email inbox communication mail postbox
📮|postbox|email letter envelope communication mail
🗳️|ballot box with ballot|election vote voting
✏️|pencil|stationery write paper writing school
✒️|black nib|pen stationery writing write fountain
🖋️|fountain pen|stationery writing write communication left
🖊️|pen|stationery writing write ballpoint communication
🖌️|paintbrush|drawing creativity art brush communication
🖍️|crayon|drawing creativity communication left lower
📝|memo|write documents stationery pencil paper
💼|briefcase|business documents work law legal
📁|file folder|documents business office closed directory
📂|open file folder|documents load
🗂️|card index dividers|organizing business stationery
📅|calendar|schedule date day emoji july
📆|tear-off calendar|schedule date planning day desk
🗒️|spiral notepad|memo stationery note pad
🗓️|spiral calendar|date schedule planning pad
📇|card index|business stationery rolodex system
📈|chart increasing|graph presentation stats recovery business
📉|chart decreasing|graph presentation stats recession business
📊|bar chart|graph presentation stats metrics
📋|clipboard|stationery documents
📌|pushpin|stationery mark here location pin
📍|round pushpin|stationery location map here dropped
📎|paperclip|documents stationery clippy
🖇️|linked paperclips|documents stationery communication link paperclip
📏|straight ruler|stationery calculate length math school
📐|triangular ruler|stationery math architect sketch set
✂️|scissors|stationery cut black cutting tool
🗃️|card file box|business stationery database
🗄️|file cabinet|filing organizing
🗑️|wastebasket|bin trash rubbish garbage toss
🔒|locked|security password padlock closed lock
🔓|unlocked|privacy security lock open padlock
🔏|locked with pen|security secret fountain ink lock
🔐|locked with key|security privacy closed lock secure
🔑|key|lock door password gold
🗝️|old key|lock door password clue
🔨|hammer|tools build create claw handyman
🪓|axe|tool chop cut hatchet split
⛏️|pick|tools dig mining pickaxe tool
⚒️|hammer and pick|tools build create tool
🛠️|hammer and wrench|tools build create spanner tool
🗡️|dagger|weapon knife
⚔️|crossed swords|weapon
💣|bomb|boom explode explosion terrorism comic
🪃|boomerang|weapon australia rebound repercussion
🏹|bow and arrow|sports archer archery sagittarius tool
🛡️|shield|protection security weapon
🪚|carpentry saw|cut chop carpenter hand lumber
🔧|wrench|tools diy ikea fix maintainer
🪛|screwdriver|tools screw tool
🔩|nut and bolt|handy tools fix screw tool
⚙️|gear|cog cogwheel tool
🗜️|clamp|tool compress compression table vice
⚖️|balance scale|law fairness weight justice libra
🦯|white cane|probing accessibility blind
🔗|link|rings url chain hyperlink linked
⛓️|chains|lock arrest chain
🪝|hook|tools catch crook curve ensnare
🧰|toolbox|tools diy fix maintainer mechanic
🧲|magnet|attraction magnetic horseshoe
🪜|ladder|tools climb rung step tool
⚗️|alembic|distilling science experiment chemistry tool
🧪|test tube|chemistry experiment lab science chemist
🧫|petri dish|bacteria biology culture lab biologist
🧬|dna|biologist genetics life double evolution
🔬|microscope|laboratory experiment zoomin science study
🔭|telescope|stars space zoom science astronomy
📡|satellite antenna|communication future radio space dish
💉|syringe|health hospital drugs blood medicine
🩸|drop of blood|period hurt harm wound bleed
💊|pill|health medicine doctor pharmacy drug
🩹|adhesive bandage|heal aid band doctor medicine
🩼|crutch|accessibility assist aid cane disability
🩺|stethoscope|health doctor heart medicine healthcheck
🩻|x-ray|skeleton medicine bones doctor medical
🚪|door|house entry exit doorway front
🛗|elevator|lift accessibility hoist
🪞|mirror|reflection reflector speculum
🪟|window|scenery air frame fresh glass
🛏️|bed|sleep rest bedroom hotel
🛋️|couch and lamp|read chill hotel lounge settee
🪑|chair|sit furniture seat
🚽|toilet|restroom washroom bathroom potty loo
🪠|plunger|toilet cup force plumber suction
🚿|shower|clean water bathroom bath head
🛁|bathtub|clean shower bathroom bath bubble
🪤|mouse trap|cheese bait mousetrap rodent snare
🪒|razor|cut sharp shave
🧴|lotion bottle|moisturizer sunscreen shampoo
🧷|safety pin|diaper punk rock
🧹|broom|cleaning sweeping witch brush sweep
🧺|basket|laundry farming picnic
🧻|roll of paper|toilet towels
🪣|bucket|water container cask pail vat
🧼|soap|bar bathing cleaning lather soapdish
🫧|bubbles|soap fun carbonation sparkling burp
🪥|toothbrush|hygiene dental bathroom brush clean
🧽|sponge|absorbing cleaning porous
🧯|fire extinguisher|quench extinguish
🛒|shopping cart|trolley
🚬|cigarette|kills tobacco joint smoke activity
⚰️|coffin|vampire dead die death rip
🪦|headstone|death rip grave cemetery graveyard
⚱️|funeral urn|dead die death rip ashes
🧿|nazar amulet|bead charm evil eye talisman
🪬|hamsa|religion protection amulet fatima hand
🗿|moai|rock easter island carving face
🪧|placard|announcement demonstration lawn picket post
🪪|identification card|document credentials license security`,
  ],
  [
    'symbols',
    'Symbols',
    '💜',
    `🏧|ATM sign|money sales cash payment bank
🚮|litter in bin sign|human info its litterbox person
🚰|potable water|liquid restroom cleaning faucet drink
♿|wheelchair symbol|disabled accessibility access accessible bathroom
🚹|men’s room|toilet restroom gender male lavatory
🚺|women’s room|woman female toilet loo restroom
🚻|restroom|toilet refresh gender bathroom lavatory
🚼|baby symbol|child change changing nursery station
🚾|water closet|toilet restroom lavatory
🛂|passport control|custom border permissions authorization roles
🛃|customs|passport border
🛄|baggage claim|airport transport
🛅|left luggage|travel baggage key locked locker
⚠️|warning|exclamation wip alert error problem
🚸|children crossing|school warning danger sign driving
⛔|no entry|limit security privacy bad denied
🚫|prohibited|forbid stop limit denied disallow
🚳|no bicycles|bikes bicycle bike cyclist prohibited
🚭|no smoking|cigarette smell smoke forbidden not
🚯|no littering|trash bin garbage circle forbidden
🚱|non-potable water|drink faucet tap circle drinking
🚷|no pedestrians|rules crossing walking circle forbidden
📵|no mobile phones|iphone mute circle cell communication
🔞|no one under eighteen|drink pub night minor circle
☢️|radioactive|nuclear danger international radiation sign
☣️|biohazard|danger sign
⬆️|up arrow|continue top direction black cardinal
↗️|up-right arrow|point direction diagonal northeast east
➡️|right arrow|next black cardinal direction east
↘️|down-right arrow|direction diagonal southeast east intercardinal
⬇️|down arrow|direction bottom black cardinal downwards
↙️|down-left arrow|direction diagonal southwest intercardinal lower
⬅️|left arrow|previous back black cardinal direction
↖️|up-left arrow|point direction diagonal northwest intercardinal
↕️|up-down arrow|direction way vertical arrows intercardinal
↔️|left-right arrow|shape direction horizontal sideways arrows
↩️|right arrow curving left|back return undo enter curved
↪️|left arrow curving right|return rotate direction email forward
⤴️|right arrow curving up|direction top heading pointing rightwards
⤵️|right arrow curving down|direction bottom curved downwards heading
🔃|clockwise vertical arrows|sync cycle round repeat arrow
🔄|counterclockwise arrows button|sync cycle anticlockwise arrow circle
🔙|BACK arrow|words return above leftwards
🔚|END arrow|words above leftwards
🔛|ON! arrow|words above exclamation left mark
🔜|SOON arrow|words above rightwards
🔝|TOP arrow|words above upwards
🛐|place of worship|religion church temple prayer building
⚛️|atom symbol|science physics chemistry atheist
🕉️|om|hinduism buddhism sikhism jainism aumkara
✡️|star of David|judaism jew jewish magen religion
☸️|wheel of dharma|hinduism buddhism sikhism jainism buddhist
☯️|yin yang|balance religion tao taoist
✝️|latin cross|christianity christian religion
☦️|orthodox cross|suppedaneum religion christian
☪️|star and crescent|islam muslim religion
☮️|peace symbol|hippie sign
🕎|menorah|hanukkah candles jewish branches candelabrum
🔯|dotted six-pointed star|religion jewish hexagram dot fortune
🪯|khanda|sikhism religion
♈|Aries|sign zodiac astrology ram
♉|Taurus|sign zodiac astrology bull
♊|Gemini|sign zodiac astrology twins
♋|Cancer|sign zodiac astrology crab
♌|Leo|sign zodiac astrology lion
♍|Virgo|sign zodiac astrology maiden virgin
♎|Libra|sign zodiac astrology balance justice
♏|Scorpio|sign zodiac astrology scorpion scorpius
♐|Sagittarius|sign zodiac astrology archer
♑|Capricorn|sign zodiac astrology goat
♒|Aquarius|sign zodiac astrology bearer water
♓|Pisces|sign zodiac astrology fish
⛎|Ophiuchus|sign constellation astrology bearer serpent
🔀|shuffle tracks button|music random arrow arrows crossed
🔂|repeat single button|loop arrow arrows circle circled
⏩|fast-forward button|play speed continue arrow black
⏭️|next track button|forward arrow bar black double
⏯️|play or pause button|arrow bar black double pointing
◀️|reverse button|left direction arrow backward black
⏪|fast reverse button|play arrow black double left
⏮️|last track button|backward arrow bar black double
🔼|upwards button|triangle direction point forward top
⏫|fast up button|direction top arrow black double
🔽|downwards button|direction bottom arrow down pointing
⏬|fast down button|direction bottom arrow black double
🎦|cinema|record film movie curtain stage
📶|antenna bars|reception phone internet connection wifi
🛜|wireless|wifi internet contactless signal
📳|vibration mode|phone cell communication heart mobile
📴|mobile phone off|mute silence quiet cell communication
♀️|female sign|woman women lady girl symbol
♂️|male sign|man boy men mars symbol
⚧️|transgender symbol|lgbtq female lgbt male pride
✖️|multiply|multiplication sign math calculation cancel
➕|plus|sign math calculation addition more
➖|minus|sign math calculation subtract less
➗|divide|division sign math calculation heavy
🟰|heavy equals sign|math equality
♾️|infinity|forever paper permanent sign unbounded
‼️|double exclamation mark|surprise bangbang punctuation red
⁉️|exclamation question mark|wat punctuation surprise interrobang red
❓|red question mark|doubt confused black ornament punctuation
❔|white question mark|doubts gray huh confused grey
❕|white exclamation mark|surprise punctuation gray wow warning
❗|red exclamation mark|heavy danger surprise punctuation wow
〰️|wavy dash|draw line moustache mustache squiggle
💱|currency exchange|money sales dollar travel bank
💲|heavy dollar sign|money sales payment currency buck
⚕️|medical symbol|health hospital aesculapius asclepius asklepios
♻️|recycling symbol|arrow environment garbage trash black
⚜️|fleur-de-lis|decorative scout new orleans saints
🔱|trident emblem|weapon spear anchor pitchfork ship
📛|name badge|fire forbid tag tofu
⭕|hollow red circle|round correct heavy large mark
✅|check mark button|agree vote election answer tick
☑️|check box with check|agree confirm vote election yes
✔️|check mark|nike answer yes tick heavy
❌|cross mark|delete remove cancel red multiplication
❎|cross mark button|deny negative square squared
➰|curly loop|scribble draw shape squiggle curl
➿|double curly loop|tape cassette curl curling voicemail
〽️|part alternation mark|graph presentation stats business economics
✳️|eight-spoked asterisk|star sparkle
✴️|eight-pointed star|shape polygon black orange
❇️|sparkle|stars awesome good fireworks
©️|copyright|license circle law legal sign
®️|registered|alphabet circle sign
™️|trade mark|trademark brand law legal sign
#️⃣|keycap #|symbol twitter hash hashtag key
*️⃣|keycap *|star asterisk
0️⃣|keycap 0|numbers null zero digit
1️⃣|keycap 1|numbers one digit
2️⃣|keycap 2|numbers prime two digit
3️⃣|keycap 3|numbers prime three digit
4️⃣|keycap 4|numbers four digit
5️⃣|keycap 5|numbers prime five digit
6️⃣|keycap 6|numbers six digit
7️⃣|keycap 7|numbers prime seven digit
8️⃣|keycap 8|numbers eight digit
9️⃣|keycap 9|numbers nine digit
🔟|keycap 10|numbers ten number
🅰️|A button (blood type)|alphabet letter capital latin negative
🆎|AB button (blood type)|alphabet negative squared
🅱️|B button (blood type)|alphabet letter capital latin negative
🆒|COOL button|words sign square squared
🆓|FREE button|words sign squared
ℹ️|information|alphabet letter info lowercase source
Ⓜ️|circled M|alphabet letter capital circle latin
🆕|NEW button|words start fresh sign squared
🅾️|O button (blood type)|alphabet letter capital latin negative
🆗|OK button|good agree yes okay sign
🆘|SOS button|help words emergency 911 distress
🆙|UP! button|above high exclamation level mark
🔴|red circle|shape error danger geometric large
🟠|orange circle|round geometric large
🟡|yellow circle|round geometric large
🟢|green circle|round geometric large
🔵|blue circle|shape icon button geometric large
🟣|purple circle|round geometric large
🟤|brown circle|round geometric large
⚫|black circle|shape button round geometric medium
⚪|white circle|shape round geometric medium
🟥|red square|card geometric large
🟧|orange square|geometric large
🟨|yellow square|card geometric large
🟩|green square|geometric large
🟦|blue square|geometric large
🟪|purple square|geometric large
🟫|brown square|geometric large
⬛|black large square|shape icon button geometric
⬜|white large square|shape icon stone button geometric
◼️|black medium square|shape button icon geometric
◻️|white medium square|shape stone icon geometric
◾|black medium-small square|icon shape button geometric
◽|white medium-small square|shape stone icon button geometric
▪️|black small square|shape icon geometric
▫️|white small square|shape icon geometric
🔶|large orange diamond|shape jewel gem geometric
🔷|large blue diamond|shape jewel gem geometric
🔸|small orange diamond|shape jewel gem geometric
🔹|small blue diamond|shape jewel gem geometric
🔺|red triangle pointed up|shape direction top geometric pointing
🔻|red triangle pointed down|shape direction bottom geometric pointing
💠|diamond with a dot|jewel blue gem crystal fancy
🔳|white square button|shape input geometric outlined
🔲|black square button|shape input frame geometric`,
  ],
  [
    'flags',
    'Flags',
    '🏁',
    `🏁|chequered flag
🚩|triangular flag
🎌|crossed flags
🏴|black flag
🏳️|white flag
🏳️‍🌈|rainbow flag
🏳️‍⚧️|transgender flag
🏴‍☠️|pirate flag
🇦🇨|flag Ascension Island
🇦🇩|flag Andorra
🇦🇪|flag United Arab Emirates
🇦🇫|flag Afghanistan
🇦🇬|flag Antigua & Barbuda
🇦🇮|flag Anguilla
🇦🇱|flag Albania
🇦🇲|flag Armenia
🇦🇴|flag Angola
🇦🇶|flag Antarctica
🇦🇷|flag Argentina
🇦🇸|flag American Samoa
🇦🇹|flag Austria
🇦🇺|flag Australia
🇦🇼|flag Aruba
🇦🇽|flag Åland Islands
🇦🇿|flag Azerbaijan
🇧🇦|flag Bosnia & Herzegovina
🇧🇧|flag Barbados
🇧🇩|flag Bangladesh
🇧🇪|flag Belgium
🇧🇫|flag Burkina Faso
🇧🇬|flag Bulgaria
🇧🇭|flag Bahrain
🇧🇮|flag Burundi
🇧🇯|flag Benin
🇧🇱|flag St. Barthélemy
🇧🇲|flag Bermuda
🇧🇳|flag Brunei
🇧🇴|flag Bolivia
🇧🇶|flag Caribbean Netherlands
🇧🇷|flag Brazil
🇧🇸|flag Bahamas
🇧🇹|flag Bhutan
🇧🇻|flag Bouvet Island
🇧🇼|flag Botswana
🇧🇾|flag Belarus
🇧🇿|flag Belize
🇨🇦|flag Canada
🇨🇨|flag Cocos (Keeling) Islands
🇨🇩|flag Congo - Kinshasa
🇨🇫|flag Central African Republic
🇨🇬|flag Congo - Brazzaville
🇨🇭|flag Switzerland
🇨🇮|flag Côte d’Ivoire
🇨🇰|flag Cook Islands
🇨🇱|flag Chile
🇨🇲|flag Cameroon
🇨🇳|flag China
🇨🇴|flag Colombia
🇨🇵|flag Clipperton Island
🇨🇷|flag Costa Rica
🇨🇺|flag Cuba
🇨🇻|flag Cape Verde
🇨🇼|flag Curaçao
🇨🇽|flag Christmas Island
🇨🇾|flag Cyprus
🇨🇿|flag Czechia
🇩🇪|flag Germany
🇩🇬|flag Diego Garcia
🇩🇯|flag Djibouti
🇩🇰|flag Denmark
🇩🇲|flag Dominica
🇩🇴|flag Dominican Republic
🇩🇿|flag Algeria
🇪🇦|flag Ceuta & Melilla
🇪🇨|flag Ecuador
🇪🇪|flag Estonia
🇪🇬|flag Egypt
🇪🇭|flag Western Sahara
🇪🇷|flag Eritrea
🇪🇸|flag Spain
🇪🇹|flag Ethiopia
🇪🇺|flag European Union
🇫🇮|flag Finland
🇫🇯|flag Fiji
🇫🇰|flag Falkland Islands
🇫🇲|flag Micronesia
🇫🇴|flag Faroe Islands
🇫🇷|flag France
🇬🇦|flag Gabon
🇬🇧|flag United Kingdom
🇬🇩|flag Grenada
🇬🇪|flag Georgia
🇬🇫|flag French Guiana
🇬🇬|flag Guernsey
🇬🇭|flag Ghana
🇬🇮|flag Gibraltar
🇬🇱|flag Greenland
🇬🇲|flag Gambia
🇬🇳|flag Guinea
🇬🇵|flag Guadeloupe
🇬🇶|flag Equatorial Guinea
🇬🇷|flag Greece
🇬🇸|flag South Georgia & South Sandwich Islands
🇬🇹|flag Guatemala
🇬🇺|flag Guam
🇬🇼|flag Guinea-Bissau
🇬🇾|flag Guyana
🇭🇰|flag Hong Kong SAR China
🇭🇲|flag Heard & McDonald Islands
🇭🇳|flag Honduras
🇭🇷|flag Croatia
🇭🇹|flag Haiti
🇭🇺|flag Hungary
🇮🇨|flag Canary Islands
🇮🇩|flag Indonesia
🇮🇪|flag Ireland
🇮🇱|flag Israel
🇮🇲|flag Isle of Man
🇮🇳|flag India
🇮🇴|flag British Indian Ocean Territory
🇮🇶|flag Iraq
🇮🇷|flag Iran
🇮🇸|flag Iceland
🇮🇹|flag Italy
🇯🇪|flag Jersey
🇯🇲|flag Jamaica
🇯🇴|flag Jordan
🇯🇵|flag Japan
🇰🇪|flag Kenya
🇰🇬|flag Kyrgyzstan
🇰🇭|flag Cambodia
🇰🇮|flag Kiribati
🇰🇲|flag Comoros
🇰🇳|flag St. Kitts & Nevis
🇰🇵|flag North Korea
🇰🇷|flag South Korea
🇰🇼|flag Kuwait
🇰🇾|flag Cayman Islands
🇰🇿|flag Kazakhstan
🇱🇦|flag Laos
🇱🇧|flag Lebanon
🇱🇨|flag St. Lucia
🇱🇮|flag Liechtenstein
🇱🇰|flag Sri Lanka
🇱🇷|flag Liberia
🇱🇸|flag Lesotho
🇱🇹|flag Lithuania
🇱🇺|flag Luxembourg
🇱🇻|flag Latvia
🇱🇾|flag Libya
🇲🇦|flag Morocco
🇲🇨|flag Monaco
🇲🇩|flag Moldova
🇲🇪|flag Montenegro
🇲🇫|flag St. Martin
🇲🇬|flag Madagascar
🇲🇭|flag Marshall Islands
🇲🇰|flag North Macedonia
🇲🇱|flag Mali
🇲🇲|flag Myanmar (Burma)
🇲🇳|flag Mongolia
🇲🇴|flag Macao SAR China
🇲🇵|flag Northern Mariana Islands
🇲🇶|flag Martinique
🇲🇷|flag Mauritania
🇲🇸|flag Montserrat
🇲🇹|flag Malta
🇲🇺|flag Mauritius
🇲🇻|flag Maldives
🇲🇼|flag Malawi
🇲🇽|flag Mexico
🇲🇾|flag Malaysia
🇲🇿|flag Mozambique
🇳🇦|flag Namibia
🇳🇨|flag New Caledonia
🇳🇪|flag Niger
🇳🇫|flag Norfolk Island
🇳🇬|flag Nigeria
🇳🇮|flag Nicaragua
🇳🇱|flag Netherlands
🇳🇴|flag Norway
🇳🇵|flag Nepal
🇳🇷|flag Nauru
🇳🇺|flag Niue
🇳🇿|flag New Zealand
🇴🇲|flag Oman
🇵🇦|flag Panama
🇵🇪|flag Peru
🇵🇫|flag French Polynesia
🇵🇬|flag Papua New Guinea
🇵🇭|flag Philippines
🇵🇰|flag Pakistan
🇵🇱|flag Poland
🇵🇲|flag St. Pierre & Miquelon
🇵🇳|flag Pitcairn Islands
🇵🇷|flag Puerto Rico
🇵🇸|flag Palestinian Territories
🇵🇹|flag Portugal
🇵🇼|flag Palau
🇵🇾|flag Paraguay
🇶🇦|flag Qatar
🇷🇪|flag Réunion
🇷🇴|flag Romania
🇷🇸|flag Serbia
🇷🇺|flag Russia
🇷🇼|flag Rwanda
🇸🇦|flag Saudi Arabia
🇸🇧|flag Solomon Islands
🇸🇨|flag Seychelles
🇸🇩|flag Sudan
🇸🇪|flag Sweden
🇸🇬|flag Singapore
🇸🇭|flag St. Helena
🇸🇮|flag Slovenia
🇸🇯|flag Svalbard & Jan Mayen
🇸🇰|flag Slovakia
🇸🇱|flag Sierra Leone
🇸🇲|flag San Marino
🇸🇳|flag Senegal
🇸🇴|flag Somalia
🇸🇷|flag Suriname
🇸🇸|flag South Sudan
🇸🇹|flag São Tomé & Príncipe
🇸🇻|flag El Salvador
🇸🇽|flag Sint Maarten
🇸🇾|flag Syria
🇸🇿|flag Eswatini
🇹🇦|flag Tristan da Cunha
🇹🇨|flag Turks & Caicos Islands
🇹🇩|flag Chad
🇹🇫|flag French Southern Territories
🇹🇬|flag Togo
🇹🇭|flag Thailand
🇹🇯|flag Tajikistan
🇹🇰|flag Tokelau
🇹🇱|flag Timor-Leste
🇹🇲|flag Turkmenistan
🇹🇳|flag Tunisia
🇹🇴|flag Tonga
🇹🇷|flag Türkiye
🇹🇹|flag Trinidad & Tobago
🇹🇻|flag Tuvalu
🇹🇼|flag Taiwan
🇹🇿|flag Tanzania
🇺🇦|flag Ukraine
🇺🇬|flag Uganda
🇺🇲|flag U.S. Outlying Islands
🇺🇳|flag United Nations
🇺🇸|flag United States
🇺🇾|flag Uruguay
🇺🇿|flag Uzbekistan
🇻🇦|flag Vatican City
🇻🇨|flag St. Vincent & Grenadines
🇻🇪|flag Venezuela
🇻🇬|flag British Virgin Islands
🇻🇮|flag U.S. Virgin Islands
🇻🇳|flag Vietnam
🇻🇺|flag Vanuatu
🇼🇫|flag Wallis & Futuna
🇼🇸|flag Samoa
🇽🇰|flag Kosovo
🇾🇪|flag Yemen
🇾🇹|flag Mayotte
🇿🇦|flag South Africa
🇿🇲|flag Zambia
🇿🇼|flag Zimbabwe
🏴󠁧󠁢󠁥󠁮󠁧󠁿|flag England
🏴󠁧󠁢󠁳󠁣󠁴󠁿|flag Scotland
🏴󠁧󠁢󠁷󠁬󠁳󠁿|flag Wales`,
  ],
];
