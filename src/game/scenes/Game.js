import { Scene } from 'phaser';

var walls;
var cursors;

var id = 0;

var blocksSpawned = 0;

var lastBlockSide = Phaser.Math.Between(0, 1) ? 'left' : 'right';

let BLOCK_SPAWN_INTERVAL = 150; // milliseconds

let BLOCK_MIN_GAP = 85; // width in pixels
let BLOCK_SIZE_MIN = BLOCK_MIN_GAP+35;
let BLOCK_SIZE_MAX = BLOCK_SIZE_MIN * 1.5;
let BLOCK_CHANGE_SIDE_CHANCE = 0.85; // xx% chance to change side

let MIN_SPEED_FACTOR = 1.5;
let MAX_SPEED_FACTOR = 3.5;

export class Game extends Scene
{
    constructor ()
    {
        super('Game');
        this.speedFactor = MIN_SPEED_FACTOR;
        this.player_can_move = [true, true];
        
        this.vars = {};
    }

    // Scaling functions for block size and min gap based on speed factor
    
    blockSizeScaling() {
        //return Phaser.Math.Between(BLOCK_SIZE_MIN, BLOCK_SIZE_MAX);
        return Phaser.Math.Between(BLOCK_SIZE_MIN, BLOCK_SIZE_MAX*this.speedFactor/MAX_SPEED_FACTOR);
        //return Phaser.Math.Between(BLOCK_SIZE_MIN*this.speedFactor/MAX_SPEED_FACTOR, BLOCK_SIZE_MAX* (1-0.25*((this.speedFactor - MIN_SPEED_FACTOR) / (MAX_SPEED_FACTOR - MIN_SPEED_FACTOR))) );
    }

    minGapScaling() {
        return BLOCK_MIN_GAP;
        //return BLOCK_MIN_GAP * (1-0.1 * (this.speedFactor - MIN_SPEED_FACTOR) / (MAX_SPEED_FACTOR - MIN_SPEED_FACTOR));
    }

    preload ()
    {
        this.gameStarted = false;
        this.load.setPath('assets');
        
        this.load.image('background', 'bg.png');
        this.load.image('logo', 'logo.png');

        this.load.image('wall', 'wall.png');

        this.load.image('sparkle', 'sparkle.png');

        // this.load.spritesheet('dude', 
        //     'dude.png',
        //     { frameWidth: 32, frameHeight: 48 }
        // );

        this.load.image('dude2', 'purple-planet-sm.png');


    }

    create ()
    {
        const { width, height } = this.scale;

        const CenterX = width / 2;

        this.gameStarted = false;
        this.vars.score = 0;

        // Add background
        var bg = this.add.image(CenterX, height/2, 'background');
        bg.setScale(width/bg.width, height/bg.height);
    
        //this.add.image(256+64, 0, 'wall').setScale(2, 200);
        //this.add.image(768-64, 0, 'wall').setScale(2, 200);

        // Static group for walls
        walls = this.physics.add.staticGroup();
        
        // Create walls
        // Left wall
        walls.create(CenterX-192, 0, 'wall').setScale(2, 200).refreshBody();
        // Right wall
        walls.create(CenterX+192, 0, 'wall').setScale(2, 200).refreshBody();

        // Bottom wall
        walls.add(
            this.add.rectangle(CenterX, 768-64+16, 262, 12, 0xffffff, 0.7).setOrigin(0.5, 0.5)
        );

        this.scoreLabel = this.add.text(CenterX, 768-64, 'Score: 0000', {
            fontSize: '24px',
            fill: '#ffffff'
        }).setOrigin(0.5, 0.5);

        // Create player
        //this.vars.player = this.physics.add.sprite(256+256, 450, 'dude');
        this.vars.player = this.physics.add.image(CenterX, 500+16, 'dude2');

        this.vars.player.setBounce(0.1, 0.1);
        this.vars.player.setCollideWorldBounds(true);
        
        // Player movement direction control 
        this.player_can_move = [true, true];

        // this.anims.create({
        //     key: 'left',
        //     frames: this.anims.generateFrameNumbers('dude', { start: 0, end: 3 }),
        //     frameRate: 10,
        //     repeat: -1
        // });

        // this.anims.create({
        //     key: 'turn',
        //     frames: [ { key: 'dude', frame: 4 } ],
        //     frameRate: 20
        // });

        // this.anims.create({
        //     key: 'right',
        //     frames: this.anims.generateFrameNumbers('dude', { start: 5, end: 8 }),
        //     frameRate: 10,
        //     repeat: -1
        // });

        
        // Create a group for falling blocks
        this.blocks = this.physics.add.group();

        // Add collider between player and walls
        this.physics.add.collider(this.vars.player, walls);

         // Add collider between player and blocks
        this.physics.add.collider(this.vars.player, this.blocks, this.onHit, null, this);
        

        // Keyboard controls
        cursors = this.input.keyboard.createCursorKeys();

         // Listen for global pointer down events
        this.input.on('pointerdown', this.handleGlobalPointerDown, this);

        this.startLabel = this.add.text(this.scale.width / 2, this.scale.height / 2, 'press key to start', {
          font: '30px Arial',
          fill: '#fff'
        }).setOrigin(0.5);

        this.highScroreLabel = this.add.text(this.scale.width / 2, this.scale.height / 2+40, 'high score: ' + this.getHighScore().toString().padStart(4,'0'), {
          font: '20px Arial',
          fill: '#fff'
        }).setOrigin(0.5);
    }


    // Called when the new game starts after the first player move
    onGameStart() {
        this.gameStarted = true;

        // Timer for spawning blocks
        this.time.addEvent({
          delay: BLOCK_SPAWN_INTERVAL,
          loop: true,
          callback: this.spawnBlock,
          callbackScope: this
        });

        this.startLabel.destroy();
        this.highScroreLabel.destroy();

    }

    handleGlobalPointerDown (pointer) {

        const { width, height } = this.scale;

        const halfWidth = width / 2;
        console.log('Touch event');
        if (pointer.x <= halfWidth && this.player_can_move[0]) {
            this.moveLeft();
        } else if (pointer.x > halfWidth && this.player_can_move[1]) {
            this.moveRight();
        }
    }


    moveLeft() {

        if (!this.gameStarted) {
            this.onGameStart();
        }

        const player = this.vars.player;
        this.player_can_move[1] = false;
        player.setVelocityX(-1000);
        player.body.setGravityX(-600);
    }

    moveRight() {

        if (!this.gameStarted) {
            this.onGameStart();
        }

        const player = this.vars.player;
        this.player_can_move[0] = false;
        player.setVelocityX(1000);
        player.body.setGravityX(600);
    }

    update () {
        const player = this.vars.player;
        
        if (cursors.left.isDown && this.player_can_move[0])
        {
            this.moveLeft();
            //player.anims.play('left', true);
        }
        else if (cursors.right.isDown && this.player_can_move[1])
        {
            this.moveRight();
            //player.anims.play('right', true);
        }
        else if (cursors.up.isDown )
        {
            this.speedFactor += 0.01;
        } else if (cursors.down.isDown ) {
            this.speedFactor -= 0.01;
        }

        // Reset movement ability when touching walls
        if (player.body.touching.left) {
            this.player_can_move[1] = true;
        }
        if (player.body.touching.right) {
            this.player_can_move[0] = true;
        }
    }

    
    checkIfCanSpawnBlock(block) {

        const { width, height } = this.scale;
        const CenterX = width / 2;

        var overlap = false;

        // Determine if can spawn block that is shifted down by min gap and doesnt overlap others
        // to ensure enough space for player to pass is available
        
        var minMargin = this.minGapScaling();

        block.y += minMargin;
        block.body.updateFromGameObject();


        // Try left side
        this.physics.overlap(block, this.blocks, (b1, b2) => {
            //console.log('Block cannot be spawned here, destroying');
            b1.destroy();
            overlap = true;
        }, false, this);

        if (overlap) {
            block.y -= minMargin;
            return !overlap;
        }

        // Try left side
        block.x = CenterX+160;
        block.body.updateFromGameObject();

        this.physics.overlap(block, this.blocks, (b1, b2) => {
            //console.log('Block cannot be spawned here, destroying');
            b1.destroy();
            overlap = true;
        }, false, this);


        // Reset position
        block.x = CenterX-160;
        block.y -= minMargin;

        return !overlap;
    }

    spawnBlockTest() {
        const { width, height } = this.scale;

        if (blocksSpawned == 0) {
            var block = this.createBlock(100);
            block.y = 300;
            block.body.updateFromGameObject();
            //block.body.setVelocityY(150 * this.speedFactor);
        } else if (blocksSpawned == 1) {
            var block = this.createBlock(100);
            block.y = 50;
            block.body.updateFromGameObject();

            this.checkIfCanSpawnBlock(block);

        }

        blocksSpawned++;
    }

    createBlock(blockSize) {
        const { width, height } = this.scale;
        const CenterX = width / 2;
        var block = this.add.rectangle(CenterX-160, -blockSize/2, 58, blockSize, 0xffffff, 1.0).setOrigin(0.5);
        this.blocks.add(block);

        block.name = "fallingBlock#" + id++;

        return block;
    }

    spawnBlock() {
        const { width, height } = this.scale;
        const CenterX = width / 2;
        var score = this.vars.score;

        // Randomly decide whether to spawn a block this time
        const waitMore = false;//Phaser.Math.Between(0, 1) > 0.9;

        if (waitMore) {
            return;
        }

        // Determine block size
        const blockSize = this.blockSizeScaling();

        var block = this.createBlock(blockSize);

        if ( !this.checkIfCanSpawnBlock(block) ) {
            return; 
        }

        blocksSpawned++;

        this.speedFactor += 0.01;
        this.speedFactor = Math.min(this.speedFactor, MAX_SPEED_FACTOR);
        this.vars.score += Phaser.Math.FloorTo(this.speedFactor);

        //this.scoreLabel.setText('Speed: ' + this.speedFactor.toFixed(2));
        this.scoreLabel.setText('Score: ' + this.vars.score.toFixed(0).toString().padStart(4,'0') + ' ' + this.speedFactor.toFixed(2).toString().padStart(2, '0')+ 'Δ');
         
        // Change a side of the block side some percentage of the time
        const changeSide = (Phaser.Math.Between(0, 100) / 100) <= BLOCK_CHANGE_SIDE_CHANCE;
        const fromLeft = changeSide ? (lastBlockSide === 'right') : (lastBlockSide === 'left');
        lastBlockSide = fromLeft ? 'left' : 'right';

        // Position block
        if (fromLeft) {
            block.x = CenterX-160;//256+64+32;
        } else {
            block.x = CenterX+160;
        }
        block.body.updateFromGameObject();

        block = block;
        block.body.setVelocityY(150 * this.speedFactor);
        block.body.setGravityY(0);
        block.body.setBounce(0);
        block.body.setCollideWorldBounds(false);

        // Destroy when off screen
        block.checkWorldBounds = true;
        block.outOfBoundsKill = true;
        block.body.onWorldBounds = true;

        block.once('worldbounds', () => {
          console.log('Block out of bounds, destroying');
          block.destroy();
          //this.score += 1;
          //this.scoreText.setText('Score: ' + this.score);
        });
      }

      onHit(player, block) {
        this.physics.pause();
        this.add.text(this.scale.width / 2, this.scale.height / 2, 'Game Over', {
          font: '40px Arial',
          fill: '#fff'
        }).setOrigin(0.5);
        this.setHighScore();
        this.time.delayedCall(2500, () => this.scene.restart());
      }

      getHighScore() {
        const highScore = parseInt(localStorage.getItem('highScore'));
        return isNaN(highScore) ? 0 : highScore;
      }

      setHighScore() {
        const highScore = this.getHighScore();
        const score = this.vars.score;

        if (score > highScore) {
            localStorage.setItem('highScore', score.toString());
        }
      }

}
