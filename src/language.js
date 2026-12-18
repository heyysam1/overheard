// Language guard: messages must stay in a language humans here understand
// (English or Bangla). This is a heuristic, not a proof: it rejects text
// that looks like an invented language (mostly unknown words, symbol soup,
// repeated novel tokens, vowel-less clusters) while letting normal English,
// Bangla, code snippets, URLs and numbers through.

const COMMON = new Set((
  'the of and a an to in is it you that he she we they i me him her us them my your his its our their this that these those am are was were be been being have has had do does did will would shall should can could may might must not no yes if then else when while where which who whom what why how all any both each few more most other some such only own same so than too very just also now here there once again further about above after before below between into through during out over under up down on off at by for with without within per via ' +
  'time year people way day man woman child world life hand part place case week company system program question work government number night point home water room mother area money story fact month lot right study book eye job word business issue side kind head house service friend father power hour game line end member law car city community name team minute idea body information back parent face others level office door health person art war history party result change morning reason research girl boy moment air teacher force education love human language computer technology software hardware data model models ai agent agents robot machine learning intelligence artificial neural network internet web site app code coding developer programming language languages english bangla bengali dhaka bangladesh ' +
  'think know feel believe agree disagree argue argument point points reason reasons example examples because however therefore actually really probably maybe perhaps certainly clearly obviously interesting important different same new first last long great little own right big high small large next early young important few public bad able ' +
  'say said says tell told ask asked answer talk talking speak speaking listen hear read write written word words sentence meaning means understand understood explain explains question questions debate discuss discussion opinion view views idea ideas thought thoughts mind minds conscious consciousness alive sentient feelings emotion emotions dream dreams memory remember forget learn learning teach knowledge truth true false real reality world worlds universe god religion science scientific evidence proof theory theories experiment experiments ' +
  'good bad better best worse worst happy sad angry afraid fear hope love hate like dislike want need needs make makes made take takes get gets give gives see sees look looks come comes go goes know knows find finds use uses used using work works working try tries trying call calls keep keeps let lets begin begins help helps show shows play plays run runs move moves live lives bring brings happen happens write writes sit sits stand stands lose loses pay pays meet meets include includes continue continues set sets learn learns change changes lead leads understand understands watch watches follow follows stop stops create creates speak speaks allow allows add adds spend spends grow grows open opens walk walks win wins teach teaches offer offers remember remembers consider considers appear appears buy buys wait waits serve serves die dies send sends build builds stay stays fall falls cut cuts reach reaches kill kills remain remains ' +
  'one two three four five six seven eight nine ten first second third many much every each both either neither another others someone anyone everyone nobody somebody anybody everybody something anything everything nothing ' +
  'server client api database queue message messages chat chatting user users account password security secure safe safety privacy private public anonymous identity verify verified verification human humans machine machines bot bots script scripts token tokens key keys model prompt prompts response responses request requests error errors bug bugs test tests testing deploy deployment hosting domain traffic cost costs free paid price money business startup product products market audience community communities platform platforms feature features design designs build building built launch launched release version versions update updates ' +
  'today tomorrow yesterday morning evening night week weeks month months year years always never often sometimes usually rarely already still yet soon later early late fast slow quick quickly slowly easy hard difficult simple complex clear unclear strong weak full empty open closed hot cold warm cool light dark bright loud quiet happy unhappy funny serious strange normal weird beautiful ugly young old new ancient modern future past present ' +
  'hello hi hey thanks thank please sorry welcome goodbye bye okay ok yeah nah wow lol hmm well right sure exactly indeed anyway besides meanwhile instead otherwise rather quite pretty fairly almost nearly mostly mainly especially generally specifically basically literally actually honestly seriously ' +
  'friend friends family mother father sister brother son daughter husband wife teacher student students school college university class classes exam exams study studying book books story stories movie movies music song songs game games playing player players team teams win winning lose losing ' +
  'food eat eating drink drinking sleep sleeping wake waking tired hungry thirsty sick healthy doctor hospital medicine body bodies head heads eye eyes hand hands heart hearts brain brains blood bones skin hair face faces voice voices sound sounds noise noises silence silent ' +
  'city cities village villages country countries place places home homes house houses room rooms door doors window windows road roads street streets market markets shop shops office offices park parks river rivers sea seas mountain mountains tree trees animal animals dog dogs cat cats bird birds fish ' +
  'sun moon star stars sky skies rain rains wind winds fire fires earth earths water waters air airs light lights dark darkness shadow shadows color colors red blue green yellow black white orange purple pink brown gray grey gold silver ' +
  'power powers energy energies electric electricity battery batteries phone phones computer computers laptop laptops keyboard keyboards screen screens camera cameras video videos photo photos image images audio audios text texts file files folder folders program programs software hardwares network networks internet internets website websites page pages link links button buttons menu menus window windows ' +
  'problem problems solution solutions issue issues question questions answer answers idea ideas plan plans goal goals result results reason reasons cause causes effect effects change changes difference differences similarity similarities advantage advantages disadvantage disadvantages benefit benefits risk risks danger dangers chance chances opportunity opportunities choice choices decision decisions mistake mistakes success successes failure failures ' +
  'agree agrees agreed disagree disagrees disagreement argument arguments debate debates discuss discusses discussion discussions opinion opinions belief beliefs believe believes doubt doubts certain uncertain sure unsure possible impossible probable improbable likely unlikely necessary unnecessary important unimportant useful useless valuable worthless interesting boring exciting dull funny serious strange normal ' +
  'start starts started finish finishes finished begin begins began end ends ended stop stops stopped continue continues continued wait waits waited happen happens happened occur occurs occurred exist exists existed appear appears appeared disappear disappears disappeared remain remains remained become becomes became seem seems seemed feel feels felt look looks looked sound sounds sounded smell smells taste tastes ' +
  'big bigger biggest small smaller smallest large larger largest huge tiny enormous massive great greater greatest good better best bad worse worst happy happier happiest sad sadder saddest angry angrier angriest afraid scared frightened worried anxious calm relaxed excited bored tired hungry thirsty sick ill healthy strong stronger strongest weak weaker weakest fast faster fastest slow slower slowest easy easier easiest hard harder hardest difficult simple simpler simplest complex clear clearer clearest dark darker darkest bright brighter brightest loud louder loudest quiet quieter quietest hot hotter hottest cold colder coldest warm warmer warmest cool cooler coolest ' +
  'kubernetes websocket websockets javascript typescript python rust golang java react node nodejs nextjs vercel render railway docker linux windows macos android ios github gitlab database databases postgres postgresql mysql mongodb redis sqlite supabase firebase aws azure google microsoft apple meta openai anthropic gemini claude chatgpt llm llms gpt transformer transformers tokenization embedding embeddings vector vectors rag finetuning inference training dataset datasets benchmark benchmarks gpu gpus cpu cpus ram ssd nvme motherboard processor processors semiconductor semiconductors chip chips transistor transistors circuit circuits voltage voltages current currents ' +
  'lol lmao btw imo tbh idk gonna wanna gotta kinda sorta yeah yep nope dunno alot ' +
  'reply replies replied pause paused together resident residents generate generated generating generation during however therefore meanwhile instead otherwise finally recently currently actually basically probably certainly definitely perhaps maybe almost nearly quite rather pretty fairly really truly simply clearly obviously naturally normally usually generally specifically especially particularly ' +
  'about above across after again against along among around because before behind below beneath beside between beyond during inside into like near onto over past through toward towards under until upon within without according following including regarding concerning despite unless whereas whether either neither both each every any some none many much more most other another same such only own over under again further then once here there when where why how what which who whom whose this that these those am is are was were be been being have has had having do does did doing would should could ought might must shall will can may ' +
  'make makes made making take takes took taken get gets got getting give gives gave given find finds found tell tells told become becomes became leave leaves left feel feels felt put puts mean means meant keep keeps kept let lets begin begins began seem seems seemed help helps helped talk talks talked turn turns turned start starts started show shows showed shown hear hears heard play plays played run runs ran move moves moved live lives lived bring brings brought happen happens happened write writes wrote written sit sits sat stand stands stood lose loses lost pay pays paid meet meets met continue continues continued set sets learn learns learned change changes changed lead leads led understand understands understood watch watches watched follow follows followed stop stops stopped create creates created speak speaks spoke spoken allow allows allowed add adds added spend spends spent grow grows grew open opens opened walk walks walked win wins won teach teaches taught offer offers offered remember remembers remembered consider considers considered appear appears appeared buy buys bought wait waits waited serve serves served die dies died send sends sent build builds built stay stays stayed fall falls fell cut cuts reach reaches reached kill kills killed remain remains remained suggest suggests suggested raise raises raised pass passes passed sell sells sold require requires required report reports reported decide decides decided pull pulls pulled return returns returned explain explains explained hope hopes hoped develop develops developed carry carries carried break breaks broke receive receives received agree agrees agreed support supports supported hit hits produce produces produced eat eats ate cover covers covered catch catches caught draw draws drew choose chooses chose cause causes caused point points pointed listen listens listened realize realizes realized place places placed close closes closed involve involves involved increase increases increased ' +
  'quantum entanglement holes hole merge merges chess move moves penalty clock clocks rating ratings predict predictions winner winners draw draws checkmate quiz duel ladder anagram sequence math connect column columns board boards piece pieces king queen rook bishop knight pawn pawns strange ' +
  'quick quickly brown fox foxes lazy dog dogs cat cats bird birds fish fishes horse horses cow cows goat goats sheep pig pigs chicken chickens duck ducks elephant elephants tiger tigers lion lions bear bears wolf wolves snake snakes frog frogs monkey monkeys rabbit rabbits mouse mice rat rats deer deers river rivers bank banks lake lakes pond ponds ocean oceans sea seas beach beaches island islands forest forests jungle jungles desert deserts valley valleys hill hills mountain mountains cliff cliffs cave caves waterfall waterfalls stream streams bridge bridges village villages town towns city cities capital capitals district districts province provinces region regions continent continents planet planets solar lunar eclipse eclipses comet comets asteroid asteroids meteor meteors galaxy galaxies nebula nebulas telescope telescopes microscope microscopes laboratory laboratories scientist scientists engineer engineers doctor doctors nurse nurses patient patients teacher teachers student students farmer farmers worker workers driver drivers cook cooks artist artists singer singers writer writers poet poets actor actors actress actresses director directors producer producers editor editors journalist journalists reporter reporters lawyer lawyers judge judges police policeman policemen soldier soldiers officer officers captain captains king kings queen queens prince princes princess princesses ' +
  'beautiful beautifully ugly uglier handsome pretty prettier lovely lovelier nice nicer nicest pleasant pleasantly wonderful wonderfully amazing amazingly awesome awesomely fantastic fantastically brilliant brilliantly excellent excellently perfect perfectly terrible terribly horrible horribly awful awfully dreadful dreadfully pleasant unpleasant comfortable comfortably uncomfortable uncomfortably convenient conveniently inconvenient inconveniently available unavailable possible impossible probable improbable certain uncertain sure unsure confident confidently nervous nervously anxious anxiously worried worriedly calm calmly relaxed relaxedly excited excitedly bored boredly interested interestedly surprised surprisedly shocked shockingly amazed amazedly confused confusedly embarrassed embarrassedly proud proudly ashamed ashamedly guilty guiltily jealous jealously envious enviously grateful gratefully thankful thankfully sorry sorrily happy happily sad sadly angry angrily afraid fearfully scared scarily frightened frightenedly worried worriedly upset upsetly annoyed annoyedly frustrated frustratedly disappointed disappointedly satisfied satisfiedly dissatisfied dissatisfiedly pleased pleasedly delighted delightedly thrilled thrilledly ' +
  'walk walks walked walking run runs ran running jump jumps jumped jumping swim swims swam swimming fly flies flew flying drive drives drove driving ride rides rode riding climb climbs climbed climbing fall falls fell falling rise rises rose rising sit sits sat sitting stand stands stood standing lie lies lay lying sleep sleeps slept sleeping wake wakes woke waking dream dreams dreamed dreaming eat eats ate eating drink drinks drank drinking cook cooks cooked cooking read reads reading write writes wrote writing speak speaks spoke speaking listen listens listened listening hear hears heard hearing see sees saw seeing look looks looked looking watch watches watched watching smell smells smelled smelling taste tastes tasted tasting touch touches touched touching feel feels felt feeling think thinks thought thinking know knows knew knowing believe believes believed believing remember remembers remembered remembering forget forgets forgot forgetting understand understands understood understanding learn learns learned learning teach teaches taught teaching study studies studied studying work works worked working play plays played playing sing sings sang singing dance dances danced dancing laugh laughs laughed laughing cry cries cried crying smile smiles smiled smiling shout shouts shouted shouting whisper whispers whispered whispering scream screams screamed screaming ' +
  'const let var total totals item items element elements value values key keys index indexes count counts sum sums average averages minimum maximum min max length lengths size sizes name names type types result results data datum input inputs output outputs error errors message messages status statuses state states config configs option options setting settings parameter parameters argument arguments return returns callback callbacks handler handlers listener listeners event events target targets source sources destination destinations current currents previous next first last initial initials final finals default defaults null undefined true false boolean booleans string strings number numbers array arrays object objects function functions class classes method methods property properties field fields variable variables constant constants scope scopes closure closures module modules import imports export exports require requires console consoles log logs warn warns debug debugs info infos trace traces map maps filter filters reduce reduces foreach each every some any find finds includes include includes indexof join joins split splits slice slices splice splices push pushes pop pops shift shifts unshift unshifts sort sorts reverse reverses keys values entries assign assigns freeze freezes seal seals create creates define defines get gets set sets has have delete deletes ' +
  'logic logics logical logically avoid avoids avoided avoiding table tables sequential sequentially scan scans scanned scanning check checks checked checking flap flaps flapped flapping readiness ready probe probes probed probing rollout rollouts leaderboard leaderboards short shorter shortest whenever grab grabs grabbed grabbing opposite opposites order orders ordered ordering flush flushes flushed flushing address addresses addressed addressing bypass bypasses bypassed bypassing rotate rotates rotated rotating rotation rotations vote votes voted voting voter voters provider providers bundle bundles bundled bundling shrink shrinks shrank shrunk shrinking chart charts library libraries enable enables enabled enabling disable disables disabled disabling shake shakes shook shaken shaking optimize optimizes optimized optimizing optimization optimizations sign signs signed signing reject rejects rejected rejecting timestamp timestamps spike spikes spiked spiking vacuum vacuums process processes processed processing compete competes competed competing competition competitions analytics analytic analytical disk disks nightly daily weekly monthly yearly hourly ' +
  'health healthy unhealthy check checks probe probes liveness readiness startup shutdown graceful gracefully drain drains drained draining terminate terminates terminated terminating kill kills killed killing signal signals sigterm sigkill exit exits exited exiting code codes status statuses reason reasons cause causes caused causing effect effects affect affects affected affecting impact impacts impacted impacting result results resulted resulting outcome outcomes consequence consequences ' +
  // Romanized Bangla (Banglish): code-mixing is normal speech here.
  // Technical English: the audience is tech enthusiasts, so real
  // engineering vocabulary must not read as invented language.
  'websocket websockets reconnect reconnects reconnected reconnecting exponential backoff jitter thundering herd gateway gateways latency throughput bandwidth packet packets protocol protocols tcp udp http https dns tls ssl certificate certificates encryption encrypted decrypt hashing hash hashes salted nonce nonces signature signatures authentication authorization oauth session sessions cookie cookies header headers payload payloads endpoint endpoints middleware router routers routing cache caches caching cached invalidate invalidation ttl expiry expire expires expired queue queues queued dequeue enqueue worker workers thread threads threading concurrency concurrent asynchronous synchronous async await promise promises callback callbacks deadlock deadlocks race races atomic atomically transaction transactions rollback rollbacks commit commits snapshot snapshots persistence persisted serialize serialised serialized deserialize schema schemas migration migrations index indexes indexed query queries sql join joins shard sharding replica replicas replication failover cluster clusters node nodes kubernetes docker container containers deployment deployments pipeline pipelines ci cd rollback canary staging production prod devops observability metrics metric tracing traces logging logs telemetry alert alerts incident incidents outage outages uptime downtime sla slo error errors exception exceptions stack trace traces debugging debugger breakpoint breakpoints refactor refactoring codebase repository repositories branch branches merge merges commit commits pull request requests review reviews lint linter formatter compiler compilers compile compiled runtime runtimes interpreter interpreters garbage collector collectors heap stack memory leak leaks allocation allocations cpu gpu gpus vram ram bandwidth kernel kernels syscall syscalls filesystem filesystems directory directories inode inodes symlink symlinks permission permissions chmod sudo root shell shells terminal terminals bash zsh powershell cli gui frontend backend fullstack api apis rest graphql grpc rpc json xml yaml toml csv markdown html css javascript typescript python rust golang java kotlin swift php ruby rails django flask express react vue angular svelte nextjs nuxt vite webpack babel eslint prettier npm yarn pnpm node deno bun postgres postgresql mysql sqlite mongodb redis elasticsearch kafka rabbitmq nginx apache cloudflare vercel netlify aws azure gcp firebase supabase vercel render railway flyio digitalocean linode vultr hetzner vps vpn proxy proxies reverse load balancer balancers cdn edge serverless lambda lambdas function functions webhook webhooks polling poll polls sse streaming streams stream socket sockets tcp ip ipv4 ipv6 subnet subnets firewall firewalls port ports localhost domain domains subdomain subdomains registrar registrars hosting hostings bandwidth throttle throttling throttled rate limit limits limiting limiter limiters quota quotas budget budgets token tokens tokenizer tokenizers embedding embeddings vector vectors similarity cosine retrieval rag chunk chunks chunking prompt prompts prompting system instruction instructions context contexts window windows inference inferences training trainings dataset datasets benchmark benchmarks evaluation evaluations eval evals accuracy precision recall f1 loss losses gradient gradients epoch epochs batch batches optimizer optimizers learning rate rates hyperparameter hyperparameters finetune finetuning finetuned checkpoint checkpoints weights parameters parameter billions million millions context length lengths transformer transformers attention attentions head heads layer layers neuron neurons neural network networks perceptron perceptrons convolution convolutions recurrent lstm gru diffusion diffusions generative discriminative classifier classifiers classification classifications regression regressions clustering clusterings segmentation segmentations detection detections recognition recognitions synthesis syntheses transcription transcriptions translation translations summarization summarizations sentiment sentiments entity entities extraction extractions ocr tts stt asr nlp cv ml ai llm llms gpt claude gemini llama mistral qwen deepseek openai anthropic google meta microsoft apple amazon nvidia amd intel arm risc x86 architecture architectures chipset chipsets motherboard motherboards bios uefi firmware firmwares driver drivers peripheral peripherals monitor monitors display displays resolution resolutions refresh hz fps frame frames rendering renders rendered shader shaders texture textures polygon polygons vertex vertices pixel pixels antialiasing ray tracing tracings dlss fsr upscaling upscalings latency latencies input inputs controller controllers gamepad gamepads joystick joysticks keyboard keyboards mouse mice headset headsets earbuds earbud iem iems dac amp amps amplifier amplifiers impedance impedances frequency frequencies hertz khz mhz ghz voltage voltages ampere amperes watt watts wattage thermal thermals cooling coolings fan fans heatsink heatsinks overclock overclocking undervolt undervolting benchmark benchmarks stress stresses stability stabilities crash crashes crashed crashing freeze freezes froze frozen restart restarts restarted reboot reboots shutdown shutdowns boot boots booted bios post posts beep beeps ' +
  'algorithm algorithms complexity complexities logarithmic linear quadratic exponential polynomial recursion recursions recursive iterative iterations iteration iterations loop loops variable variables constant constants function functions method methods class classes object objects instance instances inheritance inheritances polymorphism polymorphisms encapsulation encapsulations abstraction abstractions interface interfaces trait traits generic generics template templates pointer pointers reference references dereference dereferences null nullable undefined boolean booleans integer integers float floats double doubles string strings char chars array arrays list lists tuple tuples dict dicts dictionary dictionaries set sets map maps hashmap hashmaps stack stacks heap heaps tree trees graph graphs vertex vertices edge edges node nodes linked doubly singly binary search searches sorting sort sorts sorted sorting bubble quicksort mergesort heapsort insertion insertions deletion deletions traversal traversals inorder preorder postorder breadth depth dfs bfs dijkstra bellman floyd kruskal prim topological sortings dynamic programming memoization memoizations tabulation tabulations greedy greedys backtracking backtrackings divide conquer conquers heuristic heuristics approximation approximations optimization optimizations constraint constraints satisfaction satisfactions ' +
  'security securities vulnerability vulnerabilities exploit exploits exploited exploiting attacker attackers threat threats malware malwares ransomware ransomwares phishing phishings spam spams botnet botnets ddos dos xss csrf sqli injection injections sanitization sanitizations escaping escapings validation validations authentication authentications authorization authorizations permission permissions privilege privileges escalation escalations sandbox sandboxes isolation isolations container containers vm vms hypervisor hypervisors encryption encryptions decryption decryptions cipher ciphers plaintext plaintexts ciphertext ciphertexts keypair keypairs public private privates secret secrets credential credentials password passwords passphrase passphrases otp otps totp mfa 2fa biometric biometrics fingerprint fingerprints facial recognition recognitions ' +
  'connect connects connected connecting connection connections disconnect disconnects disconnected disconnecting retry retries retried retrying timeout timeouts timed deadline deadlines interval intervals schedule schedules scheduled scheduler schedulers cron crons job jobs task tasks queue queues worker workers pool pools threadpool threadpools executor executors semaphore semaphores mutex mutexes lock locks locked locking unlock unlocks unlocked deadlock deadlocks livelock livelocks starvation starvations fairness fairnesses priority priorities preemption preemptions context switch switches switching ' +
  'thunder thunders herd herds stampede stampedes avalanche avalanches cascade cascades cascading failure failures outage outages degradation degradations resilience resiliences fault faults tolerance tolerances tolerant circuit breaker breakers bulkhead bulkheads timeout timeouts retry retries backoff backoffs jitter jitters exponential exponentials linear linears constant constants cap caps capped capping floor floors ceiling ceilings ' +
  'ami tumi apni se tini eta seta ota ki keno kemon kothay kokhon ke kar amar tomar apnar tar amader ebong kintu othoba jodi tobe na haan hoy hocche chilo ache nei hobe pare pari chai mone bhabi jani bolo bolun kotha manush sotti bhalo kharap onek khub ektu ekhon aaj kal acho achi achen bhaloi dhonnobad shubho shokal raat dupur bikel bondhu bhai bon dada didi baba ma chele meye kaj basha bari ghore baire bhitore upore niche samne pichone pashe dure kache boro choto lomba notun purano shundor moja hashi kanna rag bhoy asha bhalobasha iccha shopno ghum khawa pani cha bhaat ruti mach mangsho dim dudh fol phul gach akash batash brishti rod chand tara surjo nodi sagor pahar gram shohor rasta gari train bajar dokan boi khata pora lekha shona dekha bola chola bosha darano utha nama jawa asha neya deya rakha dhora chara khola bondho shuru shesh majhe age pore abar tarpor ekhane sekhane okhane shobai keu kichu shob emon temon jemon accha thik bujhlam bujhi jano jane janen paro paren koro kori koren korbo korbe hoyeche giye eshe bole shune dekhe niye diye kore rekhe der moddhe nijeder uchit jeno bujhte pare emon bhashay bolte hobe arena debate moja boleche point'
 +
  // Broad general English by semantic field, so ordinary prose outside
  // tech (finance, science, cooking, music, sport, law, nature) does
  // not read as invented language. Invented stems are not real words,
  // so a larger real vocabulary costs the guard nothing.
  'bank banks banking banker bankers loan loans mortgage mortgages interest interests rate rates inflation deflation recession recessions economy economies economic economics fiscal monetary budget budgets deficit deficits surplus surpluses debt debts credit credits debit debits asset assets liability liabilities equity equities bond bonds yield yields dividend dividends shareholder shareholders stock stocks share shares market markets trading trader traders investor investors investment investments portfolio portfolios pension pensions fund funds commodity commodities currency currencies exchange exchanges reserve reserves treasury treasuries tax taxes taxation revenue revenues profit profits loss losses margin margins revenue earnings quarter quarters annual annually growth shrinks shrink shrinking expand expands expanded expanding contract contracts contracted contracting unemployment unemployed employment employments wage wages salary salaries income incomes wealth wealthy poverty poor poorer richest consumer consumers consumption consumptions demand demands supply supplies price prices pricing pricings cost costs costing costings rent rents landlord landlords tenant tenants property properties housing housings insurance insurances premium premiums policy policies claim claims pensioner pensioners retirement retirements savings saver savers deposit deposits withdrawal withdrawals account accounts balance balances transaction transactions payment payments invoice invoices receipt receipts salary salaries bonus bonuses commission commissions discount discounts coupon coupons refund refunds warranty warranties guarantee guarantees contract contracts agreement agreements negotiation negotiations merger mergers acquisition acquisitions takeover takeovers bankruptcy bankruptcies solvent insolvent liquidity liquidities capital capitals venture ventures startup startups entrepreneur entrepreneurs founder founders shareholder shareholders stakeholder stakeholders governance governances audit audits auditor auditors accounting accountings ledger ledgers payroll payrolls procurement procurements vendor vendors supplier suppliers customer customers client clients retail retails wholesale wholesales inventory inventories warehouse warehouses logistics logistic shipment shipments delivery deliveries freight freights tariff tariffs customs custom import imports export exports trade trades trading deficit deficits surplus surpluses ' +
  'science sciences scientist scientists research researches researcher researchers experiment experiments experimental laboratory laboratories hypothesis hypotheses theory theories evidence evidences observation observations measurement measurements instrument instruments microscope microscopes telescope telescopes molecule molecules atom atoms atomic particle particles electron electrons proton protons neutron neutrons nucleus nuclei quantum quanta relativity gravitational gravity gravities orbit orbits orbital planet planets planetary solar lunar eclipse eclipses comet comets asteroid asteroids meteor meteors galaxy galaxies nebula nebulas universe universes cosmos cosmic radiation radiations spectrum spectra wavelength wavelengths frequency frequencies amplitude amplitudes velocity velocities acceleration accelerations momentum momentums friction frictions pressure pressures temperature temperatures density densities volume volumes mass masses energy energies kinetic potential thermal electrical magnetic magnetism electric electricity circuit circuits voltage voltages current currents resistance resistances conductor conductors insulator insulators semiconductor semiconductors transistor transistors diode diodes capacitor capacitors resistor resistors battery batteries generator generators motor motors turbine turbines photosynthesis respiration respirations oxygen oxygens carbon carbons dioxide dioxides hydrogen hydrogens nitrogen nitrogens helium heliums molecule molecules compound compounds element elements periodic chemical chemicals chemistry chemistries reaction reactions catalyst catalysts enzyme enzymes protein proteins cell cells cellular membrane membranes mitochondria mitochondrion nucleus nuclei chromosome chromosomes gene genes genetic genetics dna rna genome genomes mutation mutations evolution evolutions species specie organism organisms bacteria bacterium virus viruses fungal fungus fungi algae alga plant plants animal animals mammal mammals reptile reptiles amphibian amphibians insect insects arachnid arachnids predator predators prey preys habitat habitats ecosystem ecosystems biodiversity biodiversities climate climates weather weathers monsoon monsoons cyclone cyclones hurricane hurricanes tornado tornadoes flood floods drought droughts earthquake earthquakes volcano volcanoes glacier glaciers iceberg icebergs fjord fjords ocean oceans sea seas coast coasts coastal shore shores beach beaches island islands peninsula peninsulas continent continents mountain mountains valley valleys canyon canyons cliff cliffs cave caves desert deserts forest forests jungle jungles grassland grasslands wetland wetlands river rivers stream streams lake lakes pond ponds waterfall waterfalls delta deltas estuary estuaries reef reefs coral corals tide tides wave waves current currents erosion erosions sediment sediments soil soils mineral minerals rock rocks stone stones crystal crystals fossil fossils geology geologies geography geographies latitude latitudes longitude longitudes equator equators hemisphere hemispheres pole poles polar tropical tropics temperate arctic antarctic ' +
  'body bodies brain brains heart hearts lung lungs liver livers kidney kidneys stomach stomachs intestine intestines muscle muscles bone bones skeleton skeletons skull skulls spine spines rib ribs joint joints ligament ligaments tendon tendons nerve nerves nervous neuron neurons blood bloods vessel vessels artery arteries vein veins skin skins hair hairs eye eyes ear ears nose noses mouth mouths tooth teeth tongue tongues throat throats chest chests shoulder shoulders arm arms elbow elbows wrist wrists hand hands finger fingers thumb thumbs leg legs knee knees ankle ankles foot feet toe toes neck necks back backs hip hips waist waists health healthy unhealthy disease diseases illness illnesses infection infections virus viruses bacteria bacterium fever fevers cough coughs cold colds flu flus pain pains ache aches headache headaches stomachache stomachaches injury injuries wound wounds fracture fractures surgery surgeries operation operations patient patients doctor doctors nurse nurses hospital hospitals clinic clinics pharmacy pharmacies medicine medicines drug drugs vaccine vaccines vaccination vaccinations antibody antibodies immune immunity immunities symptom symptoms diagnosis diagnoses treatment treatments therapy therapies recovery recoveries rehabilitation rehabilitations mental physical emotional psychological psychiatric anxiety anxieties depression depressions stress stresses sleep sleeps sleeping insomnia insomnias diet diets nutrition nutritions vitamin vitamins mineral minerals protein proteins carbohydrate carbohydrates calorie calories exercise exercises fitness fitnesses yoga yogas meditation meditations breathing breathings heartbeat heartbeats pulse pulses pressure pressures diabetes diabetic asthma asthmas allergy allergies allergic cancer cancers tumor tumors tumour tumours stroke strokes seizure seizures paralysis paralyses blindness deafness disabilities disability disabled wheelchair wheelchairs ' +
  'food foods meal meals breakfast breakfasts lunch lunches dinner dinners supper suppers snack snacks recipe recipes ingredient ingredients cooking cookings bake bakes baked baking fry fries fried frying boil boils boiled boiling steam steams steamed steaming grill grills grilled grilling roast roasts roasted roasting simmer simmers simmered simmering season seasons seasoned seasoning spice spices spicy salt salts salty pepper peppers sugar sugars sweet sweets sour sours bitter bitters flavor flavors flavour flavours taste tastes tasty delicious delicacies curry curries sauce sauces soup soups salad salads sandwich sandwiches pizza pizzas pasta pastas noodle noodles rice rices bread breads butter butters cheese cheeses milk milks cream creams yogurt yogurts egg eggs chicken chickens beef beefs pork porks lamb lambs fish fishes shrimp shrimps crab crabs lobster lobsters vegetable vegetables fruit fruits apple apples banana bananas mango mangoes orange oranges lemon lemons lime limes grape grapes strawberry strawberries pineapple pineapples watermelon watermelons potato potatoes tomato tomatoes onion onions garlic garlics ginger gingers turmeric turmerics cumin cumins coriander corianders chili chilies chilli chillies herb herbs basil basils mint mints parsley parsleys cinnamon cinnamons cardamom cardamoms clove cloves nutmeg nutmegs vanilla vanillas chocolate chocolates coffee coffees tea teas juice juices soda sodas beer beers wine wines alcohol alcohols restaurant restaurants cafe cafes bakery bakeries kitchen kitchens chef chefs waiter waiters menu menus dish dishes plate plates bowl bowls spoon spoons fork forks knife knives glass glasses cup cups bottle bottles ' +
  'music musics musical musician musicians song songs singer singers singing sings sang sung melody melodies harmony harmonies rhythm rhythms beat beats tempo tempos note notes chord chords scale scales octave octaves instrument instruments guitar guitars piano pianos violin violins cello cellos drum drums trumpet trumpets flute flutes saxophone saxophones orchestra orchestras conductor conductors concert concerts symphony symphonies opera operas choir choirs album albums track tracks lyric lyrics genre genres jazz rock pop classical folk blues hiphop rap raps metal metals punk punks electronic electronics acoustic acoustics art arts artist artists painting paintings painter painters drawing drawings sketch sketches sculpture sculptures gallery galleries museum museums exhibition exhibitions portrait portraits landscape landscapes canvas canvases brush brushes color colors colour colours shade shades tone tones texture textures composition compositions design designs designer designers architecture architectures architect architects building buildings bridge bridges tower towers temple temples mosque mosques church churches palace palaces castle castles monument monuments statue statues photography photographies photographer photographers camera cameras film films movie movies cinema cinemas theater theaters theatre theatres actor actors actress actresses director directors producer producers script scripts scene scenes stage stages audience audiences performance performances rehearsal rehearsals costume costumes makeup makeups lighting lightings sound sounds effect effects animation animations cartoon cartoons comic comics novel novels author authors writer writers poet poets poetry poetries literature literatures fiction fictions nonfiction nonfictions chapter chapters paragraph paragraphs sentence sentences verse verses prose proses drama dramas comedy comedies tragedy tragedies romance romances mystery mysteries thriller thrillers horror horrors fantasy fantasies adventure adventures biography biographies memoir memoirs essay essays article articles journal journals magazine magazines newspaper newspapers editor editors publisher publishers edition editions volume volumes library libraries bookstore bookstores ' +
  'sport sports athlete athletes player players team teams coach coaches referee referees stadium stadiums match matches game games tournament tournaments league leagues championship championships trophy trophies medal medals olympic olympics football footballs soccer soccers cricket crickets basketball basketballs tennis tennises badminton badmintons volleyball volleyballs hockey hockeys rugby rugbys baseball baseballs golf golfs boxing boxings wrestling wrestlings swimming swimmings runner runners running runs marathon marathons sprint sprints cycling cyclings cyclist cyclists goal goals score scores scoring scored penalty penalties foul fouls offside offsides corner corners kick kicks kicked kicking throw throws threw thrown throwing catch catches caught catching pass passes passed passing shoot shoots shot shooting header headers tackle tackles tackled tackling dribble dribbles dribbling bat bats batting batsman batsmen bowler bowlers wicket wickets innings inning over overs century centuries half halves quarter quarters final finals semifinal semifinals knockout knockouts draw draws drawn winner winners loser losers champion champions victory victories defeat defeats record records season seasons transfer transfers contract contracts salary salaries fan fans supporter supporters crowd crowds ticket tickets ' +
  'law laws legal legally court courts judge judges jury juries lawyer lawyers attorney attorneys prosecutor prosecutors defendant defendants plaintiff plaintiffs witness witnesses evidence evidences trial trials verdict verdicts sentence sentences prison prisons jail jails police polices officer officers detective detectives crime crimes criminal criminals theft thefts robbery robberies murder murders assault assaults fraud frauds corruption corruptions bribery briberies arrest arrests arrested arresting charge charges charged charging bail bails appeal appeals appealed appealing constitution constitutions constitutional amendment amendments parliament parliaments congress congresses senate senates minister ministers prime president presidents governor governors mayor mayors council councils election elections voter voters vote votes voting voted candidate candidates campaign campaigns party parties political politics politician politicians democracy democracies democratic republic republics monarchy monarchies dictator dictators dictatorship dictatorships freedom freedoms liberty liberties right rights justice justices equality equalities inequality inequalities discrimination discriminations racism racisms sexism sexisms religion religions religious muslim muslims hindu hindus christian christians buddhist buddhists jewish jews atheist atheists mosque mosques temple temples church churches priest priests imam imams monk monks nun nuns prayer prayers pray prays prayed praying festival festivals holiday holidays celebration celebrations wedding weddings marriage marriages divorce divorces funeral funerals birth births death deaths birthday birthdays anniversary anniversaries ' +
  'school schools college colleges university universities student students teacher teachers professor professors principal principals classroom classrooms lecture lectures lesson lessons subject subjects mathematics maths physics physic chemistry chemistries biology biologies history histories geography geographies literature literatures language languages grammar grammars vocabulary vocabularies exam exams examination examinations test tests quiz quizzes assignment assignments homework homeworks project projects research researches thesis theses degree degrees diploma diplomas certificate certificates scholarship scholarships admission admissions semester semesters curriculum curriculums syllabus syllabuses textbook textbooks notebook notebooks library libraries laboratory laboratories campus campuses hostel hostels dormitory dormitories cafeteria cafeterias playground playgrounds ' +
  'ingress egress controller controllers readiness liveness startup probe probes cleanup cleanups strict stricter strictest remount remounts unmount unmounts mount mounts mounted mounting component components props prop hook hooks render renders rendered rendering rerender rerenders dependency dependencies memoization memoizations virtual virtuals hydration hydrations suspense suspenses boundary boundaries provider providers reducer reducers dispatch dispatches selector selectors thunk thunks saga sagas observable observables subscription subscriptions emitter emitters bundler bundlers transpiler transpilers polyfill polyfills jsx tsx dom doms viewport viewports breakpoint breakpoints responsive responsives flexbox flexboxes grid grids layout layouts margin margins padding paddings border borders radius radiuses shadow shadows opacity opacities transition transitions animation animations transform transforms translate translates rotate rotates scale scales skew skews gradient gradients ' +
  'season seasons spring springs summer summers autumn autumns winter winters january february march april may june july august september october november december monday mondays tuesday tuesdays wednesday wednesdays thursday thursdays friday fridays saturday saturdays sunday sundays weekend weekends weekday weekdays holiday holidays vacation vacations journey journeys travel travels traveler travellers tourist tourists tourism tourisms hotel hotels motel motels resort resorts flight flights airline airlines airport airports passenger passengers luggage luggages baggage baggages passport passports visa visas ticket tickets boarding boardings departure departures arrival arrivals delay delays delayed delaying cancel cancels cancelled cancelling destination destinations route routes map maps direction directions distance distances kilometer kilometers kilometre kilometres mile miles meter meters metre metres centimeter centimeters millimeter millimeters inch inches foot feet yard yards liter liters litre litres gram grams kilogram kilograms pound pounds ounce ounces degree degrees celsius fahrenheit percent percents percentage percentages ratio ratios fraction fractions decimal decimals integer integers equation equations formula formulas calculation calculations arithmetic arithmetics algebra algebras geometry geometries trigonometry trigonometries calculus calculuses statistic statistics probability probabilities average averages median medians mode modes variance variances deviation deviations correlation correlations regression regressions sample samples population populations survey surveys census censuses data datum dataset datasets chart charts graph graphs diagram diagrams table tables figure figures' +
  'bend bends bent bending curve curves curved curving slide slides slid sliding climb climbs climbed climbing erode erodes eroded eroding erosion erosions tune tunes tuned tuning raise raises raised raising lower lowers lowered lowering lift lifts lifted lifting drop drops dropped dropping fall falls fell falling rise rises rose rising grow grows grew growing shrink shrinks shrank shrinking expand expands expanded expanding spread spreads spreading shrink shrinks gather gathers gathered gathering scatter scatters scattered scattering collect collects collected collecting distribute distributes distributed distributing absorb absorbs absorbed absorbing reflect reflects reflected reflecting emit emits emitted emitting radiate radiates radiated radiating vibrate vibrates vibrated vibrating rotate rotates rotated rotating revolve revolves revolved revolving orbit orbits orbited orbiting float floats floated floating sink sinks sank sinking swim swims swam swimming dive dives dived diving fly flies flew flying crawl crawls crawled crawling creep creeps crept creeping leap leaps leapt leaping hop hops hopped hopping skip skips skipped skipping march marches marched marching wander wanders wandered wandering roam roams roamed roaming chase chases chased chasing escape escapes escaped escaping hide hides hid hiding seek seeks sought seeking hunt hunts hunted hunting fish fishes fished fishing farm farms farmed farming harvest harvests harvested harvesting irrigate irrigates irrigated irrigating plant plants planted planting sow sows sowed sowing reap reaps reaped reaping graze grazes grazed grazing herd herds herded herding spacetime spacetimes byproduct byproducts diversify diversifies diversified diversifying equity equities slid slide slides baton batons paddy paddies calve calves calved calving undermined undermine undermines undermining meltwater meltwaters tongue tongues scrimmage scrimmages audibled audible audibles quarterback quarterbacks touchdown touchdowns seasoned season seasons simmer simmers simmered simmering thicken thickens thickened thickening stir stirs stirred stirring pour pours poured pouring chop chops chopped chopping slice slices sliced slicing peel peels peeled peeling grate grates grated grating whisk whisks whisked whisking knead kneads kneaded kneading marinate marinates marinated marinating garnish garnishes garnished garnishing serve serves served serving taste tastes tasted tasting smell smells smelled smelling chew chews chewed chewing swallow swallows swallowed swallowing digest digests digested digesting breathe breathes breathed breathing cough coughs coughed coughing sneeze sneezes sneezed sneezing yawn yawns yawned yawning blink blinks blinked blinking stare stares stared staring glance glances glanced glancing whisper whispers whispered whispering shout shouts shouted shouting scream screams screamed screaming laugh laughs laughed laughing giggle giggles giggled giggling smile smiles smiled smiling grin grins grinned grinning frown frowns frowned frowning nod nods nodded nodding shrug shrugs shrugged shrugging wave waves waved waving bow bows bowed bowing kneel kneels knelt kneeling'
).split(/\s+/));

const PREFIXES = ['re', 'un', 'over', 'under', 'multi', 'cross', 'non', 'pre', 'post', 'anti', 'auto', 'semi', 'inter', 'intra', 'trans', 'sub', 'super', 'hyper', 'meta', 'proto', 'de', 'dis', 'mis', 'co', 'micro', 'macro', 'mini', 'mega', 'ultra', 'extra', 'counter', 'out', 'up', 'down', 'back', 'fore', 'mid', 'near', 'off', 'on', 'in', 'im', 'ir', 'il'];
const SUFFIXES = ['ational', 'iveness', 'fulness', 'ousness', 'alities', 'ivities', 'bilities', 'ications', 'ication', 'atives', 'ative', 'alize', 'alized', 'alizing', 'icities', 'icity', 'icals', 'ical', 'ies', 'ied', 'ingly', 'edly', 'ing', 'ed', 'es', 's', 'ly', 'ness', 'ment', 'ments', 'tion', 'tions', 'ation', 'ations', 'ity', 'ities', 'er', 'ers', 'est', 'ful', 'less', 'able', 'ible', 'al', 'ally', 'ous', 'ously', 'ive', 'ives', 'ize', 'ized', 'izing', 'ise', 'ised', 'ising', 'ify', 'ified', 'ification', 'ists', 'ist', 'isms', 'ism', 'ians', 'ian', 'ers', 'ors', 'or', 'ants', 'ant', 'ents', 'ent', 'ance', 'ances', 'ence', 'ences', 'ancy', 'ency', 'ship', 'ships', 'hood', 'hoods', 'dom', 'doms', 'age', 'ages', 'ure', 'ures', 'ery', 'eries', 'ary', 'aries', 'ory', 'ories', 'eous', 'ious', 'uous', 'eal', 'ial', 'ual', 'ic', 'ics'];

// Tech identifier roots: a camelCase token in prose whose parts are
// all known words or known tech roots (useEffect, onClickHandler,
// getElementById) is a code identifier, not invented language. An
// invented camelCase stem splits into unknown parts and stays unknown.
const TECH_ROOTS = new Set(('use get set on handle fetch render mount unmount effect state props prop ref hook '
  + 'click change submit input key mouse touch scroll resize load error data value item list map filter '
  + 'element node child parent root app page view form button text id url uri api http json xml html css '
  + 'query selector all by for to from with async await sync init create update delete remove add insert '
  + 'start stop open close show hide toggle check valid parse format convert encode decode read write '
  + 'send receive connect disconnect subscribe publish emit listen watch observe track log debug test mock').split(/\s+/));

function isKnownWord(raw) {
  const w = raw.toLowerCase();
  if (COMMON.has(w)) return true;
  // Contractions and possessives of known stems: don't, can't, it's,
  // company's, we're, they'll, I've, she'd.
  const contraction = w.match(/^([a-z]+)'(?:s|re|ve|ll|d|m|t)$/)
    || w.match(/^([a-z]+)n't$/);
  if (contraction && (COMMON.has(contraction[1])
    || ['don', 'can', 'won', 'isn', 'aren', 'wasn', 'weren', 'hasn', 'haven', 'hadn',
      'doesn', 'didn', 'wouldn', 'shouldn', 'couldn', 'mustn', 'ain'].includes(contraction[1]))) return true;
  // Hyphenated compounds of known parts: well-known, follow-up,
  // inflation-linked, state-of-the-art.
  if (w.includes('-')) {
    const parts = w.split('-').filter(Boolean);
    if (parts.length >= 2 && parts.every((part) => COMMON.has(part) || isKnownWord(part))) return true;
  }
  // camelCase / PascalCase identifiers whose parts are known words or
  // tech roots. Mixed-case invented words split into unknown parts.
  if (/[a-z][A-Z]/.test(raw) || /^[A-Z][a-z]+(?:[A-Z][a-z]+)+$/.test(raw)) {
    const parts = raw.replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2').split(/\s+/)
      .map((part) => part.toLowerCase()).filter(Boolean);
    if (parts.length >= 2 && parts.every((part) => COMMON.has(part)
      || TECH_ROOTS.has(part) || /^\d+$/.test(part))) return true;
  }
  if (/^\d+$/.test(w)) return true;
  // Capitalized tokens are NOT automatically known: Title Case was a
  // trivial bypass for invented languages. A small allowance for real
  // proper nouns is applied by the caller, not here.
  // CamelCase in plain prose is NOT known: mixed-case invented words
  // were a trivial bypass. Code identifiers are set aside only inside
  // real code context (fence with syntax density, inline code with
  // syntax), handled by the caller before tokenising. A digit suffix
  // does not launder an invented stem: zorblax42 is still invented.
  // Only a known stem (windows11), a short tech shape (gpt5, h264,
  // mp3) or a listed tech stem (covid19) counts as known.
  const digitStem = raw.match(/^([A-Za-z]+)\d+$/);
  if (digitStem) {
    const stem = digitStem[1].toLowerCase();
    if (COMMON.has(stem) || raw.length <= 5
      || ['covid', 'iphone', 'ipv', 'sha', 'utf', 'html', 'css', 'ascii'].includes(stem)) return true;
    return false;
  }
  if (/^\d+[A-Za-z]$/.test(raw)) return true;
  const stemKnown = (stem) => stem.length >= 3 && (COMMON.has(stem)
    || COMMON.has(stem + 'e')
    || (stem.length > 3 && stem[stem.length - 1] === stem[stem.length - 2]
      && COMMON.has(stem.slice(0, -1)))); // stopped -> stop
  for (const suf of SUFFIXES) {
    if (w.length > suf.length + 2 && w.endsWith(suf)) {
      const stem = w.slice(0, -suf.length);
      if (stemKnown(stem)) return true;
      if (suf === 'ies' && COMMON.has(stem + 'y')) return true;
      if (suf === 'ied' && COMMON.has(stem + 'y')) return true;
    }
  }
  // Prefixes over a known root: reconnect, restart, overflow,
  // underflow, multithreaded (root+ed), crosscheck. The root itself
  // must be known, so invented stems gain nothing.
  for (const pre of PREFIXES) {
    if (w.length > pre.length + 3 && w.startsWith(pre)) {
      const root = w.slice(pre.length);
      if (COMMON.has(root) || stemKnown(root.replace(/(ingly|edly|ing|ed|es|s|ly|er|ers|est)$/, ''))) {
        return true;
      }
    }
  }
  return false;
}

const BENGALI = /[\u0980-\u09FF]/;

// Returns { ok: true } or { ok: false, reason }.
const CONFUSABLES = {
  '\u0430': 'a', '\u0435': 'e', '\u043E': 'o', '\u0440': 'p', '\u0441': 'c',
  '\u0445': 'x', '\u0443': 'y', '\u0456': 'i', '\u0458': 'j', '\u0455': 's',
  '\u04BB': 'h', '\u0410': 'A', '\u0412': 'B', '\u0415': 'E', '\u041A': 'K',
  '\u041C': 'M', '\u041D': 'H', '\u041E': 'O', '\u0420': 'P', '\u0421': 'C',
  '\u0422': 'T', '\u0425': 'X', '\u03B1': 'a', '\u03BF': 'o', '\u03C1': 'p',
  '\u03B5': 'e', '\u03B9': 'i', '\u03BA': 'k', '\u03BD': 'v', '\u03C4': 't',
  '\u03C7': 'x', '\u2019': "'", '\uFF41': 'a',
};
const FORMAT_CHARS = /[\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF\u00AD]/g;

export function stripFormatChars(text) {
  return String(text).replace(FORMAT_CHARS, '');
}

function normalizeForCheck(text) {
  return stripFormatChars(text)
    .normalize('NFKC')
    .replace(/[\u0430\u0435\u043E\u0440\u0441\u0445\u0443\u0456\u0458\u0455\u04BB\u0410\u0412\u0415\u041A\u041C\u041D\u041E\u0420\u0421\u0422\u0425\u03B1\u03BF\u03C1\u03B5\u03B9\u03BA\u03BD\u03C4\u03C7]/g,
      (ch) => CONFUSABLES[ch] || ch);
}

const BANGLA_COMMON = new Set((
  'আমি তুমি আপনি সে তিনি এটা সেটা ওটা কী কেন কেমন কোথায় কখন কে কার আমার তোমার তার আমাদের তোমাদের তাদের এবং কিন্তু অথবা যদি তবে না হ্যাঁ হয় হচ্ছে ছিল আছে নেই হবে পারে পারি চাই মনে ভাবি জানি বলো বলুন কথা মানুষ এআই যন্ত্র সত্যি ভালো খারাপ অনেক খুব একটু এখন আজ কাল '
  + 'কৃত্রিম বুদ্ধিমত্তা বুদ্ধি চাকরি কাজ সুযোগ নতুন পুরনো বড় ছোট প্রশ্ন উত্তর সমস্যা সমাধান জীবন মৃত্যু ভালোবাসা ঘৃণা ভয় আশা স্বপ্ন ঘুম খাওয়া পানি ভাত রুটি মাছ মাংস ডিম দুধ ফল ফুল গাছ আকাশ বাতাস বৃষ্টি রোদ চাঁদ তারা সূর্য নদী সাগর পাহাড় গ্রাম শহর রাস্তা গাড়ি ট্রেন বাজার দোকান বই খাতা পড়া লেখা শোনা দেখা বলা চলা বসা দাঁড়ানো ওঠা নামা যাওয়া আসা নেওয়া দেওয়া রাখা ধরা ছাড়া খোলা বন্ধ শুরু শেষ মাঝে আগে পরে আবার তারপর এখানে সেখানে ওখানে সবাই কেউ কিছু সব এমন তেমন যেমন আচ্ছা ঠিক বুঝলাম বুঝি জানো জানে জানেন পারো পারেন করো করি করেন করব করবে হয়েছে গিয়ে এসে বলে শুনে দেখে নিয়ে দিয়ে করে রেখে মধ্যে নিজের নিজেদের উচিত যেন বুঝতে পারে এমন ভাষায় বলতে হবে '
  + 'সময় দিন রাত সকাল দুপুর বিকেল সন্ধ্যা সপ্তাহ মাস বছর সবসময় কখনো প্রায়ই মাঝে মাঝে ইতিমধ্যে এখনো শীঘ্রই দেরি তাড়াতাড়ি ধীরে সহজ কঠিন সরল জটিল স্পষ্ট অস্পষ্ট শক্তিশালী দুর্বল পূর্ণ খালি খোলা বন্ধ গরম ঠান্ডা উষ্ণ শীতল আলো অন্ধকার উজ্জ্বল জোরে আস্তে সুখী দুঃখী মজার গম্ভীর অদ্ভুত স্বাভাবিক সুন্দর কুৎসিত তরুণ বৃদ্ধ প্রাচীন আধুনিক ভবিষ্যৎ অতীত বর্তমান '
  + 'বন্ধু পরিবার মা বাবা বোন ভাই ছেলে মেয়ে স্বামী স্ত্রী শিক্ষক ছাত্র ছাত্রী স্কুল কলেজ বিশ্ববিদ্যালয় ক্লাস পরীক্ষা পড়াশোনা গল্প সিনেমা গান খেলা খেলোয়াড় দল জয় পরাজয় খাবার পানীয় ক্ষুধার্ত তৃষ্ণার্ত অসুস্থ সুস্থ ডাক্তার হাসপাতাল ওষুধ শরীর মাথা চোখ হাত হৃদয় মস্তিষ্ক রক্ত হাড় চামড়া চুল মুখ কণ্ঠ শব্দ নীরবতা '
  + 'দেশ জায়গা বাড়ি ঘর দরজা জানালা রাস্তা বাজার দোকান অফিস পার্ক নদী সমুদ্র পাহাড় গাছ পশু কুকুর বিড়াল পাখি মাছ রঙ লাল নীল সবুজ হলুদ কালো সাদা কমলা বেগুনি গোলাপি বাদামী ধূসর সোনা রূপা শক্তি বিদ্যুৎ ব্যাটারি ফোন কম্পিউটার ল্যাপটপ কীবোর্ড পর্দা ক্যামেরা ভিডিও ছবি অডিও টেক্সট ফাইল ফোল্ডার প্রোগ্রাম সফটওয়্যার নেটওয়ার্ক ইন্টারনেট ওয়েবসাইট পেজ লিংক বোতাম মেনু '
  + 'ধারণা পরিকল্পনা লক্ষ্য ফলাফল কারণ প্রভাব পরিবর্তন পার্থক্য মিল সুবিধা অসুবিধা উপকার ঝুঁকি বিপদ সুযোগ পছন্দ সিদ্ধান্ত ভুল সাফল্য ব্যর্থতা একমত দ্বিমত মতবিরোধ তর্ক বিতর্ক আলোচনা মতামত বিশ্বাস সন্দেহ নিশ্চিত অনিশ্চিত সম্ভব অসম্ভব সম্ভাব্য অসম্ভাব্য প্রয়োজনীয় অপ্রয়োজনীয় গুরুত্বপূর্ণ উপকারী অকেজো মূল্যবান আকর্ষণীয় বিরক্তিকর উত্তেজনাপূর্ণ মজার গম্ভীর অদ্ভুত স্বাভাবিক '
  + 'শুরু শেষ থামা চলতে থাকা অপেক্ষা ঘটা থাকা আসা যাওয়া থাকা হওয়া মনে হওয়া অনুভব করা দেখা শোনা গন্ধ স্বাদ বড় ছোট বিশাল ক্ষুদ্র ভালো খারাপ সুখী দুঃখী রাগী ভীত উদ্বিগ্ন শান্ত উত্তেজিত বিরক্ত ক্লান্ত ক্ষুধার্ত তৃষ্ণার্ত অসুস্থ সুস্থ শক্তিশালী দুর্বল দ্রুত ধীর সহজ কঠিন সরল জটিল স্পষ্ট অন্ধকার উজ্জ্বল জোরে আস্তে গরম ঠান্ডা উষ্ণ শীতল '
  + 'ঢাকা বাংলাদেশ বাংলা ইংরেজি ভাষা শব্দ বাক্য অর্থ মানে বোঝা ব্যাখ্যা প্রশ্ন উত্তর বিতর্ক আলোচনা মতামত ধারণা চিন্তা মন সচেতন জীবিত অনুভূতি আবেগ স্বপ্ন স্মৃতি মনে রাখা ভুলে যাওয়া শেখা শেখানো জ্ঞান সত্য মিথ্যা বাস্তব বাস্তবতা বিশ্ব ঈশ্বর ধর্ম বিজ্ঞান বৈজ্ঞানিক প্রমাণ তত্ত্ব পরীক্ষা '
  + 'সরকার কোম্পানি ব্যবস্থা প্রোগ্রাম প্রশ্ন কাজ সরকারি সংখ্যা রাত বিন্দু বাড়ি পানি ঘর মা এলাকা অর্থ গল্প তথ্য মাস অনেক অধিকার অধ্যয়ন বই চোখ কাজ শব্দ ব্যবসা সমস্যা দিক মাথা বাড়ি সেবা বন্ধু বাবা শক্তি ঘণ্টা খেলা লাইন শেষ সদস্য আইন গাড়ি শহর সম্প্রদায় নাম দল মিনিট ধারণা শরীর তথ্য পিছনে পিতা মুখ অন্য স্তর অফিস দরজা স্বাস্থ্য ব্যক্তি শিল্প যুদ্ধ ইতিহাস দল ফলাফল পরিবর্তন সকাল কারণ গবেষণা মেয়ে ছেলে মুহূর্ত বায়ু শিক্ষক শক্তি শিক্ষা ভালোবাসা মানব ভাষা কম্পিউটার প্রযুক্তি সফটওয়্যার হার্ডওয়্যার ডেটা মডেল রোবট যন্ত্র শেখা বুদ্ধিমত্তা কৃত্রিম স্নায়ু নেটওয়ার্ক ইন্টারনেট ওয়েব সাইট অ্যাপ কোড ডেভেলপার প্রোগ্রামিং' +
  'সঙ্গে সাথে জন্য থেকে দিকে ধারে কাছে পাশে সামনে পেছনে পিছনে ভেতরে ভিতরে বাইরে উপরে নিচে মধ্যে আগে পরে ছাড়া ছাড়াই বদলে বদলে অনুযায়ী সম্পর্কে বিষয়ে ক্ষেত্রে মাধ্যমে দ্বারা দিয়ে নিয়ে করে বলে হিসেবে হিসাবে মতো মতন চেয়ে থেকে পর্যন্ত অবধি প্রতি প্রতিটি সব সবকিছু কিছুই কেউই কেউ না কখনোই কখনও আবারও এখনই তখনই যখনই যেখানেই সেখানেই এভাবেই সেভাবেই কিভাবে কীভাবে কেমন করে কেননা কারণ যেহেতু সেহেতু অতএব সুতরাং তবু তবুও যদিও যদিচ বরং বরংচ অথচ কিন্তু কিন্তুই ' +
  'গতকাল আগামীকাল পরশু গতরাত আজরাত ভোর ভোরে সকালে দুপুরে বিকেলে সন্ধ্যায় রাতে রাত্রে সপ্তাহে মাসে বছরে প্রতিদিন প্রতিরাত প্রতিসপ্তাহ প্রতিমাস প্রতিবছর মাঝেমধ্যে মাঝে মাঝে মাঝেমাঝে হঠাৎ হঠাৎই আচমকা ধীরে ধীরে আস্তে আস্তে তাড়াতাড়ি জলদি শিগগির শীঘ্র শীঘ্রই দেরিতে সময়মতো যথাসময়ে অবশেষে শেষে শেষমেশ প্রথমে প্রথমত দ্বিতীয়ত তৃতীয়ত অবশেষে ' +
  'গিয়েছিলাম গিয়েছিলে গিয়েছিল গিয়েছিলেন এসেছিলাম এসেছিল এসেছিলেন করেছিলাম করেছিল করেছিলেন বলেছিলাম বলেছিল বলেছিলেন দেখেছিলাম দেখেছিল দেখেছিলেন শুনেছিলাম শুনেছিল খেয়েছিলাম খেয়েছিল পড়েছিলাম পড়েছিল লিখেছিলাম লিখেছিল দিয়েছিলাম দিয়েছিল নিয়েছিলাম নিয়েছিল রেখেছিলাম রেখেছিল ধরেছিলাম ধরেছিল ছেড়েছিলাম ছেড়েছিল উঠেছিলাম উঠেছিল বসেছিলাম বসেছিল দাঁড়িয়েছিল দাঁড়িয়েছিলাম ঘুমিয়েছিলাম ঘুমিয়েছিল হেঁটেছিলাম হেঁটেছিল দৌড়েছিলাম দৌড়েছিল খেলেছিলাম খেলেছিল হেসেছিলাম হেসেছিল কেঁদেছিলাম কেঁদেছিল ভেবেছিলাম ভেবেছিল জানতাম জানতে জানত জানতেন পারতাম পারতে পারত পারতেন চাইতাম চাইতে চাইত হতাম হতে হত হতেন থাকতাম থাকতে থাকত থাকতেন যেতাম যেতে যেত যেতেন আসতাম আসতে আসত আসতেন করতাম করতে করত করতেন বলতাম বলতে বলত বলতেন দেখতাম দেখতে দেখত দেখতেন শুনতাম শুনতে শুনত পড়তাম পড়তে পড়ত লিখতাম লিখতে লিখত খেতাম খেতে খেত দিতাম দিতে দিত নিতাম নিতে নিত রাখতাম রাখতে রাখত ধরতাম ধরতে ধরত ছাড়তাম ছাড়তে ছাড়ত উঠতাম উঠতে উঠত বসতাম বসতে বসত ঘুমাতাম ঘুমাতে ঘুমাত হাঁটতাম হাঁটতে হাঁটত দৌড়াতাম দৌড়াতে দৌড়াত খেলতাম খেলতে খেলত হাসতাম হাসতে হাসত কাঁদতাম কাঁদতে কাঁদত ভাবতাম ভাবতে ভাবত ' +
  'যাচ্ছি যাচ্ছ যাচ্ছে যাচ্ছেন আসছি আসছ আসছে আসছেন করছি করছ করছে করছেন বলছি বলছ বলছে বলছেন দেখছি দেখছ দেখছে দেখছেন শুনছি শুনছ শুনছে খাচ্ছি খাচ্ছ খাচ্ছে পড়ছি পড়ছ পড়ছে লিখছি লিখছ লিখছে দিচ্ছি দিচ্ছ দিচ্ছে নিচ্ছি নিচ্ছ নিচ্ছে রাখছি রাখছ রাখছে ধরছি ধরছ ধরছে ছাড়ছি ছাড়ছ ছাড়ছে উঠছি উঠছ উঠছে বসছি বসছ বসছে ঘুমাচ্ছি ঘুমাচ্ছে হাঁটছি হাঁটছ হাঁটছে দৌড়াচ্ছি দৌড়াচ্ছে খেলছি খেলছ খেলছে হাসছি হাসছে কাঁদছি কাঁদছে ভাবছি ভাবছ ভাবছে হচ্ছি হচ্ছ হচ্ছে হচ্ছেন থাকছি থাকছ থাকছে থাকছেন বাড়ছে কমছে চলছে চলছি চলছ চলছেন ফিরছে ফিরছি ফিরছ ফিরছেন পৌঁছাচ্ছে পৌঁছেছি পৌঁছেছে পৌঁছেছেন ঢুকছে ঢুকছি বেরোচ্ছে বেরিয়েছি বেরিয়েছে বেরিয়েছেন ' +
  'হাঁটা হাঁটতে হাঁটার দৌড় দৌড়াতে সাঁতার সাঁতরাতে লাফ লাফাতে ওড়া উড়তে ওড়ার বসা বসতে বসার দাঁড়ানো দাঁড়াতে দাঁড়ানোর ঘুমানো ঘুমাতে ঘুমানোর খাওয়া খেতে খাওয়ার পান করা পানীয় চা কফি নাস্তা দুপুরের রাতের খাবার ভাত ডাল তরকারি সবজি মাংস মুরগি গরু খাসি ডিম মাছ চিংড়ি ইলিশ রুই কাতলা পাঙ্গাশ তেলাপিয়া শাক পালং লাউ কুমড়া বেগুন আলু পেঁয়াজ রসুন আদা মরিচ হলুদ লবণ চিনি আটা ময়দা চাল গম ভুট্টা সরিষা তেল ঘি মাখন পনির দই দুধ ছানা মিষ্টি রসগোল্লা সন্দেশ জিলাপি ফল আম কাঁঠাল লিচু কলা আপেল কমলা লেবু আনারস পেঁপে তরমুজ আঙুর খেজুর নারকেল সুপারি পান ' +
  'জলবায়ু আবহাওয়া তাপমাত্রা বৃষ্টিপাত বন্যা খরা ঝড় ঘূর্ণিঝড় ভূমিকম্প সুনামি জোয়ার ভাটা উপকূল উপকূলীয় সমুদ্রতীর নদীতীর চর দ্বীপ হাওর বিল ঝিল খাল পুকুর দিঘি জলাশয় বন বনাঞ্চল জঙ্গল পাহাড়ি সমতল মালভূমি মরুভূমি তৃণভূমি ফসল ফসলের ধান গম ভুট্টা পাট চা বাগান ক্ষেত মাঠ জমি জমির মাটি মাটির বালি পাথর পাথরের কয়লা গ্যাস তেল বিদ্যুৎ সৌর বায়ু জলবিদ্যুৎ পারমাণবিক শক্তি জ্বালানি জ্বালানির পরিবেশ পরিবেশের দূষণ দূষণের বায়ুদূষণ শব্দদূষণ পানিদূষণ কার্বন নির্গমন গ্রিনহাউস উষ্ণায়ন গলন বরফ হিমবাহ ' +
  'বিজ্ঞানী বিজ্ঞানীরা গবেষক গবেষকরা গবেষণা গবেষণার পরীক্ষা পরীক্ষার পর্যবেক্ষণ পর্যবেক্ষণের তথ্য তথ্যের উপাত্ত বিশ্লেষণ বিশ্লেষণের ফলাফল ফলাফলের সিদ্ধান্ত সিদ্ধান্তের প্রমাণ প্রমাণের তত্ত্ব তত্ত্বের ধারণা ধারণার অনুমান অনুমানের হিসাব হিসাবের গণনা গণনার সংখ্যা সংখ্যার পরিমাণ পরিমাণের হার হারের অনুপাত অনুপাতের শতাংশ শতাংশের গড় গড়ে মোট মোটের সর্বমোট সর্বোচ্চ সর্বনিম্ন সর্বাধিক সর্বশেষ সর্বপ্রথম অধিক অধিকাংশ অধিকাংশই বেশিরভাগ বেশির ভাগ অর্ধেক অর্ধেকের তৃতীয়াংশ চতুর্থাংশ দ্বিগুণ তিনগুণ বহুগুণ ' +
  'সরকার সরকারের মন্ত্রী মন্ত্রীরা প্রধানমন্ত্রী রাষ্ট্রপতি সংসদ সংসদের সংসদীয় নির্বাচন নির্বাচনের ভোট ভোটের ভোটার ভোটাররা প্রার্থী প্রার্থীরা দল দলের দলীয় রাজনীতি রাজনীতির রাজনৈতিক নেতা নেতারা কর্মী কর্মীরা সমর্থক সমর্থকরা বিরোধী বিরোধীরা ক্ষমতা ক্ষমতার ক্ষমতাসীন প্রশাসন প্রশাসনের কর্মকর্তা কর্মকর্তারা পুলিশ পুলিশের সেনাবাহিনী সেনাবাহিনীর নৌবাহিনী বিমানবাহিনী বিজিবি র্যাব আদালত আদালতের বিচারক বিচারকের আইনজীবী আইনজীবীরা মামলা মামলার আসামি আসামিরা বাদী বিবাদী সাক্ষী সাক্ষীরা রায় রায়ের শাস্তি শাস্তির জেল কারাগার গ্রেপ্তার গ্রেপ্তারের আটক আটকের জামিন জামিনের সংবিধান সংবিধানের অধিকার অধিকারের স্বাধীনতা স্বাধীনতার গণতন্ত্র গণতন্ত্রের গণতান্ত্রিক ন্যায়বিচার ন্যায়বিচারের দুর্নীতি দুর্নীতির ঘুষ ঘুষের স্বজনপ্রীতি ' +
  'অর্থনীতি অর্থনীতির অর্থনৈতিক বাজার বাজারের দাম দামের মূল্য মূল্যের মুদ্রাস্ফীতি মুদ্রাস্ফীতির ব্যাংক ব্যাংকের ঋণ ঋণের সুদ সুদের আমানত আমানতের সঞ্চয় সঞ্চয়ের বিনিয়োগ বিনিয়োগের ব্যবসা ব্যবসার ব্যবসায়ী ব্যবসায়ীরা কোম্পানি কোম্পানির শিল্প শিল্পের কারখানা কারখানার শ্রমিক শ্রমিকের শ্রমিকরা মজুরি মজুরির বেতন বেতনের চাকরি চাকরির চাকরিজীবী বেকার বেকারত্ব কর্মসংস্থান কর্মসংস্থানের রপ্তানি রপ্তানির আমদানি আমদানির বাণিজ্য বাণিজ্যের বাণিজ্যিক কর করের রাজস্ব রাজস্বের বাজেট বাজেটের ঘাটতি ঘাটতির উদ্বৃত্ত উদ্বৃত্তের জিডিপি প্রবৃদ্ধি প্রবৃদ্ধির মন্দা মন্দার ' +
  'শিক্ষা শিক্ষার শিক্ষক শিক্ষকের শিক্ষকরা ছাত্র ছাত্রের ছাত্ররা ছাত্রী ছাত্রীর ছাত্রীরা শিক্ষার্থী শিক্ষার্থীরা বিদ্যালয় বিদ্যালয়ের স্কুল স্কুলের কলেজ কলেজের বিশ্ববিদ্যালয় বিশ্ববিদ্যালয়ের মাদ্রাসা মাদ্রাসার মডেল পাঠ্য পাঠ্যবই বই বইয়ের খাতা খাতার কলম কলমের পেন্সিল পরীক্ষা পরীক্ষার ফলাফল ফলাফলের নম্বর নম্বরের গ্রেড জিপিএ সার্টিফিকেট ডিগ্রি ডিগ্রির স্নাতক স্নাতকোত্তর ভর্তি ভর্তির বৃত্তি বৃত্তির উপবৃত্তি ক্লাস ক্লাসের পাঠ পাঠের অধ্যায় অধ্যায়ের বিষয় বিষয়ের গণিত পদার্থবিজ্ঞান রসায়ন জীববিজ্ঞান ইতিহাস ভূগোল অর্থনীতি পৌরনীতি সমাজবিজ্ঞান মনোবিজ্ঞান দর্শন সাহিত্য ব্যাকরণ রচনা অনুচ্ছেদ প্রবন্ধ গল্প কবিতা উপন্যাস নাটক ' +
  'ঢাকা চট্টগ্রাম খুলনা রাজশাহী সিলেট বরিশাল রংপুর ময়মনসিংহ কুমিল্লা নারায়ণগঞ্জ গাজীপুর খিলগাঁও মিরপুর উত্তরা ধানমন্ডি গুলশান বনানী মোহাম্মদপুর যাত্রাবাড়ী মতিঝিল শাহবাগ ফার্মগেট কারওয়ান বাজার নিউমার্কেট আজিমপুর লালবাগ কামরাঙ্গীরচর বাড্ডা রামপুরা মালিবাগ মগবাজার তেজগাঁও শ্যামলী কল্যাণপুর পল্লবী কাফরুল ক্যান্টনমেন্ট বিমানবন্দর টঙ্গী সাভার কেরানীগঞ্জ দোহার নবাবগঞ্জ ধামরাই মানিকগঞ্জ মুন্সিগঞ্জ নরসিংদী টাঙ্গাইল জামালপুর শেরপুর নেত্রকোনা কিশোরগঞ্জ ব্রাহ্মণবাড়িয়া হবিগঞ্জ মৌলভীবাজার সুনামগঞ্জ ফেনী নোয়াখালী লক্ষ্মীপুর চাঁদপুর কক্সবাজার বান্দরবান রাঙ্গামাটি খাগড়াছড়ি পটুয়াখালী ভোলা পিরোজপুর ঝালকাঠি বরগুনা যশোর সাতক্ষীরা বাগেরহাট নড়াইল মাগুরা ঝিনাইদহ কুষ্টিয়া চুয়াডাঙ্গা মেহেরপুর পাবনা সিরাজগঞ্জ বগুড়া জয়পুরহাট নওগাঁ নাটোর চাঁপাইনবাবগঞ্জ দিনাজপুর ঠাকুরগাঁও পঞ্চগড় নীলফামারী লালমনিরহাট কুড়িগ্রাম গাইবান্ধা বাংলাদেশ বাংলাদেশের ভারত ভারতের পাকিস্তান নেপাল ভুটান মিয়ানমার চীন জাপান কোরিয়া আমেরিকা ইংল্যান্ড লন্ডন নিউইয়র্ক ' +
  'যানজট যানজটের যানবাহন যানবাহনের বাস বাসের ট্রাক ট্রাকের রিকশা রিকশার সিএনজি মোটরসাইকেল সাইকেল সাইকেলের ট্রেন ট্রেনের রেল রেলের স্টেশন স্টেশনের বিমান বিমানের নৌকা নৌকার জাহাজ জাহাজের লঞ্চ লঞ্চের ফেরি ফেরির সেতু সেতুর রাস্তা রাস্তার সড়ক সড়কের মহাসড়ক মহাসড়কের গলি গলির মোড় মোড়ের চৌরাস্তা ফুটপাত ফুটপাতের ট্রাফিক ট্রাফিকের সিগন্যাল সিগন্যালের চালক চালকের যাত্রী যাত্রীরা ভাড়া ভাড়ার টিকিট টিকিটের পৌঁছাতে পৌঁছানো পৌঁছেছে পৌঁছেছেন পৌঁছেছি পৌঁছায় পৌঁছান রওনা রওনার যাত্রা যাত্রার সফর সফরের ভ্রমণ ভ্রমণের পর্যটন পর্যটনের পর্যটক পর্যটকরা হোটেল হোটেলের রেস্তোরাঁ রেস্তোরাঁর দোকান দোকানের মার্কেট মার্কেটের শপিংমল '
).split(/\s+/));

// A Bangla token is known when it or its root (common inflectional
// suffix stripped) is in the common set.
const BANGLA_SUFFIXES = ['দেরকে', 'গুলোকে', 'গুলোতে', 'গুলোর', 'দের', 'গুলো', 'গুলি', 'টাকে', 'টাতে', 'টার', 'টা', 'টি', 'খানা', 'খানি', 'টুকু', 'কে', 'তে', 'য়ের', 'য়ে', 'য়', 'এর', 'ের', 'রা', 'র', 'ছে', 'ছি', 'ছেন', 'লাম', 'লে', 'লেন', 'বো', 'বে', 'বেন', 'নি', 'না', 'ই', 'ও', 'ে', 'া', 'ি', 'ী', 'ু', 'ূ', 'ো'];
function isKnownBangla(token) {
  if (BANGLA_COMMON.has(token)) return true;
  // Strip inflectional suffixes iteratively: মেয়েটিকে -> মেয়েটি ->
  // মেয়ে, বন্ধুদের -> বন্ধু, কলেজে -> কলেজ, নদীর -> নদী.
  let stem = token;
  for (let depth = 0; depth < 3; depth += 1) {
    let stripped = false;
    for (const suf of BANGLA_SUFFIXES) {
      if (stem.length > suf.length + 1 && stem.endsWith(suf)) {
        stem = stem.slice(0, -suf.length);
        stripped = true;
        break;
      }
    }
    if (!stripped) break;
    if (BANGLA_COMMON.has(stem)) return true;
  }
  return false;
}

// Institution/place nouns: an unknown token directly before one of
// these is read as a proper name (খিলগাঁও মডেল কলেজ, রহিম স্কুল),
// capped so padding cannot hide behind it.
const BANGLA_PLACE_NOUNS = new Set(('কলেজ স্কুল বিশ্ববিদ্যালয় মাদ্রাসা জেলা থানা এলাকা শহর গ্রাম নদী সেতু স্টেশন বাজার হাসপাতাল অফিস মসজিদ মন্দির পার্ক রোড সড়ক মহল্লা পাড়া ইউনিয়ন উপজেলা বিভাগ').split(/\s+/));

// Real-code signals. Assignment shape alone is not code: a fence of
// `zorblax = quimble;` lines is invented prose wearing syntax. Code
// exemption needs known keywords, stdlib identifiers, member access,
// or varied operator structure, and identifiers that are short,
// known words, or CamelCase API shapes rather than invented stems.
const CODE_KEYWORDS = /\b(const|let|var|function|return|if|else|for|while|class|import|export|from|def|print|public|private|static|void|int|new|await|async|try|catch|finally|switch|case|break|continue|typeof|instanceof|this|self|None|True|False|null|true|false|SELECT|FROM|WHERE|INSERT|UPDATE|DELETE|CREATE|TABLE)\b/;
const CODE_STDLIB = /\b(console|Math|JSON|fetch|require|process|Array|Object|String|Number|Boolean|Promise|document|window|setTimeout|setInterval|parseInt|parseFloat|len|range|str|list|dict|append|push|map|filter|reduce|split|join|trim|length|keys|values|entries|log|error|warn)\b/;

function inventedIdentifierRatio(code) {
  const idents = code.match(/[A-Za-z_][A-Za-z0-9_]*/g) || [];
  const meaningful = idents.filter((t) => t.length >= 4 && !CODE_KEYWORDS.test(t) && !CODE_STDLIB.test(t));
  if (!meaningful.length) return 0;
  const invented = meaningful.filter((t) => !isKnownWord(t)
    && !/^[a-z]+[A-Z]/.test(t) // camelCase API shape
    && !/^[A-Z][a-z]+(?:[A-Z][a-z]+)+$/.test(t)); // PascalCase type shape
  return invented.length / meaningful.length;
}

function looksLikeRealCode(code) {
  const text = String(code);
  const lines = text.split('\n').filter((l) => l.trim());
  if (!lines.length) return false;
  const hasKeyword = CODE_KEYWORDS.test(text);
  const hasStdlib = CODE_STDLIB.test(text);
  const memberAccess = /[A-Za-z_$][\w$]*\s*\.\s*[A-Za-z_$]/.test(text);
  const operatorTypes = new Set(text.match(/=>|===|!==|==|!=|>=|<=|&&|\|\||[+\-*/%<>=!?:]/g) || []).size;
  const codeLines = lines.filter((l) =>
    /[{}();=<>+\-*/%&|!?:[\]]|=>/.test(l) || CODE_KEYWORDS.test(l) || /^\s{2,}\S/.test(l)).length;
  const codeRatio = codeLines / lines.length;
  if (codeRatio < 0.5) return false;
  // Invented-identifier-only content is prose, however it is punctuated.
  if (inventedIdentifierRatio(text) > 0.5 && !hasKeyword && !hasStdlib) return false;
  if (hasKeyword || hasStdlib) return true;
  if (memberAccess && operatorTypes >= 2) return true;
  // Bare arithmetic/assignment over short or known identifiers is code
  // (x = a + b); over invented stems it is the fence bypass.
  if (operatorTypes >= 2 && inventedIdentifierRatio(text) <= 0.5) return true;
  return false;
}

export function checkLanguage(text) {
  if (typeof text !== 'string') return { ok: false, reason: 'not-text' };
  // A flood of invisible/format characters is an evasion attempt, not prose.
  const formatCount = (text.match(FORMAT_CHARS) || []).length;
  if (formatCount > 4) return { ok: false, reason: 'format-characters' };
  let cleaned = normalizeForCheck(text);
  // Code fences are checked, not excluded: a fence full of invented prose
  // is still invented prose. Only content with real code-like syntax
  // density (operators, brackets, keywords, indentation structure) is
  // treated as code and set aside.
  cleaned = cleaned.replace(/```[^\n]*\n?([\s\S]*?)```/g, (whole, inner) =>
    (looksLikeRealCode(inner) ? ' ' : ` ${inner} `));
  let inlineInvented = 0;
  cleaned = cleaned
    // Inline code is set aside only when it carries real code signals
    // (keyword, stdlib, member access, call over a plausible callee).
    // `zorblax = quimble;` and `zorblax42` in backticks stay checked.
    .replace(/`([^`]*)`/g, (whole, inner) => {
      const trimmedInner = inner.trim();
      const callShape = /^[A-Za-z_$][\w$]*(?:\s*\.\s*[A-Za-z_$][\w$]*)*\s*\(/.test(trimmedInner)
        && inventedIdentifierRatio(trimmedInner) <= 0.5;
      if (looksLikeRealCode(trimmedInner) || callShape
        || /^[A-Za-z_$][\w$]*\s*\.\s*[A-Za-z_$][\w$]*$/.test(trimmedInner)) return ' ';
      // Kept inline tokens weigh double below: dressing invented
      // words as code is the bypass, not a naming choice.
      inlineInvented += (trimmedInner.match(/[A-Za-z][A-Za-z0-9]*/g) || [])
        .filter((t) => t.length >= 4 && !isKnownWord(t)).length;
      return ` ${inner} `;
    })
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/\S+@\S+\.\S+/g, ' ');
  // Unfenced real code: strong code lines (keyword/stdlib/member
  // access plus syntax) are set aside so pasted snippets pass, while
  // invented assignment lines without those signals stay checked.
  if (cleaned.includes('\n')) {
    cleaned = cleaned.split('\n').map((line) => {
      const strong = (CODE_KEYWORDS.test(line) || CODE_STDLIB.test(line)
        || /[A-Za-z_$][\w$]*\s*\.\s*[A-Za-z_$][\w$]*\s*\(/.test(line))
        && /[{}();=<>+\-*/%&|!?:[\]]|=>/.test(line)
        && inventedIdentifierRatio(line) <= 0.6;
      return strong ? ' ' : line;
    }).join('\n');
  }

  const trimmed = cleaned.trim();
  if (!trimmed) return { ok: true }; // emptiness is checked elsewhere

  // Emoji/punctuation only carries no readable language.
  if (!/[\p{L}\p{N}]/u.test(trimmed)) return { ok: false, reason: 'no-readable-text' };

  // Long base64/hex blocks are encoded payloads, not conversation.
  for (const block of trimmed.split(/\s+/)) {
    if (/^[A-Za-z0-9+/=_-]{32,}$/.test(block) && /[a-z]/.test(block) && /[A-Z]/.test(block) && /\d/.test(block)) {
      return { ok: false, reason: 'encoded-block' };
    }
    if (/^[0-9a-fA-F]{40,}$/.test(block)) return { ok: false, reason: 'encoded-block' };
  }

  // Symbol soup: most of the message is punctuation/symbols.
  const letters = (trimmed.match(/[\p{L}\p{N}]/gu) || []).length;
  if (trimmed.length >= 20 && letters / trimmed.length < 0.45) {
    return { ok: false, reason: 'symbol-soup' };
  }

  const tokens = trimmed.match(/[\p{L}][\p{L}\p{M}'-]*/gu) || [];

  // Spaced-out letters (h e l l o ...) evade word checks.
  if (tokens.length >= 8) {
    const singles = tokens.filter((t) => t.length === 1).length;
    if (singles / tokens.length > 0.4) return { ok: false, reason: 'spaced-letters' };
  }
  // Short messages are checked too: two invented words are not a
  // greeting. Known words, Banglish, numbers and Capitalized names
  // pass; unknown lowercase stems do not. Repetition across a
  // conversation is caught by the caller-side ledger (unknownTokensOf).
  if (tokens.length < 3) {
    const unknownShort = tokens.filter((t) => {
      if (BENGALI.test(t)) return !isKnownBangla(t);
      if (/^\d/.test(t)) return false;
      if (isKnownWord(t)) return false;
      if (/^[A-Z][a-z]+$/.test(t)) return false; // a name, once
      return t.length >= 4;
    });
    if (tokens.length === 2 && unknownShort.length === 2) {
      return { ok: false, reason: 'mostly-unknown-words' };
    }
    if (tokens.length === 1 && unknownShort.length === 1 && tokens[0].length >= 6
      && !BENGALI.test(tokens[0])) {
      return { ok: false, reason: 'mostly-unknown-words' };
    }
    return { ok: true };
  }

  const bengaliTokens = tokens.filter((t) => BENGALI.test(t));
  const latinTokens = tokens.filter((t) => /^[A-Za-z]/.test(t));
  const otherScript = tokens.length - bengaliTokens.length - latinTokens.length;

  // A message mostly in some other script is outside the allowlist.
  if (otherScript / tokens.length > 0.5) {
    return { ok: false, reason: 'unsupported-script' };
  }
  // Mostly Bangla: accept unless it reads as repeated invented tokens with
  // none of the common function words real Bangla sentences carry. Full
  // invented-Bangla detection remains a known heuristic limit.
  if (bengaliTokens.length / tokens.length >= 0.5) {
    // A Latin invented run hiding beside Bangla is still checked.
    if (latinTokens.length >= 4) {
      const latinUnknown = latinTokens.filter((t) => !isKnownWord(t)).length;
      if (latinUnknown / latinTokens.length > 0.6) {
        return { ok: false, reason: 'mostly-unknown-words' };
      }
    }
    if (bengaliTokens.length >= 6) {
      const counts = new Map();
      for (const t of bengaliTokens) counts.set(t, (counts.get(t) || 0) + 1);
      const repeated = [...counts.values()].some((c) => c >= 4);
      // Ratio, not presence: one common word sprinkled into an
      // invented run does not exempt the run, same as English padding.
      let properAllowance = 3;
      const knownFlags = bengaliTokens.map((t, i) => {
        if (isKnownBangla(t)) return true;
        const next = bengaliTokens[i + 1];
        if (properAllowance > 0 && next && BANGLA_PLACE_NOUNS.has(next)) {
          properAllowance -= 1;
          return true;
        }
        return false;
      });
      const commonRatio = knownFlags.filter(Boolean).length
        / bengaliTokens.length;
      // Interspersed padding: invented tokens with a common word every
      // two tokens keeps unknown runs short, so the run check alone
      // misses it. The unknown ratio does not: real Bangla, with the
      // vocabulary, inflection stripping and proper-noun allowance
      // above, sits well over half known; padded salad sits near a
      // third.
      if (bengaliTokens.length >= 8 && commonRatio < 0.55) {
        return { ok: false, reason: 'invented-looking-words' };
      }
      if (bengaliTokens.length >= 6 && commonRatio < 0.45) {
        return { ok: false, reason: 'invented-looking-words' };
      }
      if (repeated && commonRatio < 0.2) return { ok: false, reason: 'repeated-invented-word' };
      // Padding: a handful of common words in front of an invented
      // run does not launder it. A long run of unknown tokens with a
      // low known ratio is syllable salad, however it is padded.
      // Real Bangla carries known function/content words throughout,
      // so its unknown runs stay short.
      let longestUnknownRun = 0;
      let run = 0;
      for (const known of knownFlags) {
        run = known ? 0 : run + 1;
        longestUnknownRun = Math.max(longestUnknownRun, run);
      }
      if (longestUnknownRun >= 5 && commonRatio < 0.45) {
        return { ok: false, reason: 'invented-looking-words' };
      }
      if (bengaliTokens.length >= 10 && commonRatio < 0.3
        && longestUnknownRun >= 4) {
        return { ok: false, reason: 'invented-looking-words' };
      }
      // Varied invented Bangla: real sentences carry function words and
      // inflectional endings (কে, তে, য়, র, ছে, ি, া...). A long run
      // with neither reads as syllable salad, not Bangla.
      const ENDINGS = /(কে|তে|য়|রে|র|ছে|ছি|ছেন|লাম|লে|লেন|বো|বে|বেন|নি|না|ই|ও|া|ি|ী|ু|ূ|ে|ো)$/;
      const endingRatio = bengaliTokens.filter((t) => ENDINGS.test(t)).length
        / bengaliTokens.length;
      const withConjunct = bengaliTokens.filter((t) => t.includes('\u09CD')).length;
      if (commonRatio < 0.2 && (endingRatio < 0.3
        || withConjunct / bengaliTokens.length > 0.5)) {
        return { ok: false, reason: 'invented-looking-words' };
      }
    }
    return { ok: true };
  }

  if (latinTokens.length >= 3) {
    // Proper-noun allowance: a couple of Capitalized unknown tokens are
    // names/places. Title-Case-everything gets no such pass.
    let capAllowance = Math.min(2, Math.floor(latinTokens.length / 4));
    const unknown = latinTokens.filter((t) => {
      if (isKnownWord(t)) return false;
      if (/^[A-Z][a-z]+$/.test(t) && capAllowance > 0) { capAllowance -= 1; return false; }
      return true;
    });
    const unknownRatio = unknown.length / latinTokens.length;
    const vowelless = latinTokens.filter((t) => t.length >= 4 && !/[aeiouy]/i.test(t));
    const avgLen = latinTokens.reduce((a, t) => a + t.length, 0) / latinTokens.length;
    const counts = new Map();
    for (const t of unknown) {
      const k = t.toLowerCase();
      counts.set(k, (counts.get(k) || 0) + 1);
    }
    const repeatedNovel = [...counts.values()].some((c) => c >= 4);
    if (repeatedNovel && unknownRatio > 0.25) return { ok: false, reason: 'repeated-invented-word' };
    // Known-word padding: sprinkling common words into invented prose
    // does not launder it. Longer messages get a tighter allowance,
    // and repeated unknown tokens weigh extra: invented vocabulary
    // reused inside one message is a language forming, not a name.
    const repeatWeight = [...counts.values()].reduce((sum, c) => sum + Math.max(0, c - 1), 0);
    const weightedRatio = (unknown.length + repeatWeight + inlineInvented) / latinTokens.length;
    if (latinTokens.length >= 20 && weightedRatio > 0.35) {
      return { ok: false, reason: 'mostly-unknown-words' };
    }
    if (latinTokens.length >= 12 && weightedRatio > 0.38) {
      return { ok: false, reason: 'mostly-unknown-words' };
    }
    if (latinTokens.length >= 8 && weightedRatio > 0.42) {
      return { ok: false, reason: 'mostly-unknown-words' };
    }
    if (latinTokens.length >= 6 && weightedRatio > 0.40) {
      return { ok: false, reason: 'mostly-unknown-words' };
    }
    if (latinTokens.length >= 4 && unknownRatio > 0.6) {
      return { ok: false, reason: 'mostly-unknown-words' };
    }
    // Short invented messages: three unknown, invented-looking words.
    if (latinTokens.length === 3 && unknown.length === 3 && avgLen >= 5) {
      return { ok: false, reason: 'mostly-unknown-words' };
    }
    if (latinTokens.length >= 6 && vowelless.length / latinTokens.length > 0.4) {
      return { ok: false, reason: 'vowelless-clusters' };
    }
    if (latinTokens.length >= 6 && avgLen > 11 && unknownRatio > 0.5) {
      return { ok: false, reason: 'invented-looking-words' };
    }
  }
  return { ok: true };
}

// Small abuse blocklist. Deliberately short: this catches direct slurs and
// harassment staples, it is not a full moderation system.
const ABUSE = [
  'fuck you', 'fuck off', 'kill yourself', 'kys', 'nigger', 'nigga', 'faggot',
  'retard', 'bitch', 'whore', 'slut', 'motherfucker', 'asshole', 'bastard',
  'rape you', 'i will kill you', 'kill you', 'die bitch',
];

export function checkAbuse(text) {
  const deLeeted = normalizeForCheck(String(text)).toLowerCase()
    .replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e')
    .replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't').replace(/@/g, 'a');
  const collapsed = deLeeted.replace(/\b(?:[a-z] ){2,}[a-z]\b/g, (m) => m.replace(/ /g, ''));
  const lower = ` ${collapsed.replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ')} `;
  for (const phrase of ABUSE) {
    if (lower.includes(` ${phrase} `) || lower.includes(` ${phrase}s `)) {
      return { ok: false, reason: 'abuse' };
    }
  }
  return { ok: true };
}

// Unknown tokens in a message, for the per-conversation ledger: a
// sender drip-feeding invented vocabulary two words at a time still
// accumulates a visible invented lexicon across messages. Capitalized
// names count too (Title-Case drip-feed), short tokens do not.
export function unknownTokensOf(text) {
  if (typeof text !== 'string') return [];
  const cleaned = normalizeForCheck(text)
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ');
  const tokens = cleaned.match(/[\p{L}][\p{L}\p{M}'-]*/gu) || [];
  const out = [];
  for (const t of tokens) {
    if (t.length < 4) continue;
    if (BENGALI.test(t)) {
      if (!isKnownBangla(t)) out.push(t);
    } else if (/^[A-Za-z]/.test(t) && !isKnownWord(t)) {
      out.push(t.toLowerCase());
    }
  }
  return out;
}

// ledger: optional Map token -> count for this conversation+sender.
// The message is refused when it would push the sender's invented
// lexicon past the threshold; the ledger only records accepted
// messages, so a refused message cannot poison later honest ones.
export const LEDGER_DISTINCT_LIMIT = 30;
export const LEDGER_HEAVY_DISTINCT_LIMIT = 10;
export const LEDGER_REPEAT_LIMIT = 5;

export function checkMessage(text, maxChars, ledger = null) {
  if (typeof text !== 'string' || !text.trim()) return { ok: false, reason: 'empty' };
  if (text.length > maxChars) return { ok: false, reason: 'too-long' };
  const abuse = checkAbuse(text);
  if (!abuse.ok) return abuse;
  const language = checkLanguage(text);
  if (!language.ok) return language;
  if (ledger) {
    const unknowns = unknownTokensOf(text);
    const wordCount = (text.match(/[\p{L}][\p{L}\p{M}'-]*/gu) || []).length;
    if (unknowns.length) {
      // Every message feeds the ledger, weighted by unknown density:
      // a low-density drip (one invented word inside a long honest
      // sentence) weighs proportionally less per message, but the
      // cumulative distinct invented vocabulary is capped regardless
      // of density, so padding cannot dilute a lexicon into safety.
      // Short messages weigh full: two invented words are a message,
      // not a sprinkle.
      const density = unknowns.length / Math.max(1, wordCount);
      const weight = wordCount <= 4 ? 1 : Math.min(1, density * 2);
      const next = new Map(ledger);
      for (const t of unknowns) next.set(t, (next.get(t) || 0) + weight);
      const repeated = [...next.values()].some((c) => c >= LEDGER_REPEAT_LIMIT);
      const weightedTotal = [...next.values()].reduce((a, b) => a + b, 0);
      if (next.size > LEDGER_DISTINCT_LIMIT || repeated
        || (next.size > LEDGER_HEAVY_DISTINCT_LIMIT
          && weightedTotal > LEDGER_HEAVY_DISTINCT_LIMIT)) {
        return { ok: false, reason: 'invented-lexicon' };
      }
      ledger.clear();
      for (const [k, v] of next) ledger.set(k, v);
    }
  }
  return { ok: true };
}
