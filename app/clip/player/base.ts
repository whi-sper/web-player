// @ts-nocheck
import * as PIXI from 'pixi.js'
// tslint:disable-next-line: no-var-requires
require('pixi-projection')
import EE from 'eventemitter3'
import throttle from 'lodash.throttle'
import {
  TimelineItem, LocalFilter, PlayerData, PlayerOptions, TransitionItem, StickerItem,
} from './types'
import BaseObject from './objects/BaseObject'
import VideoRenderObject from './objects/VideoRenderObject'
import ImageRenderObject from './objects/ImageRenderObject'
import { preprocessing, clamp, roundFloat, formatData } from './utils/utils'
import TransitionRenderObject from './objects/TransitionRenderObject'
import TextureManager from './TextureManager'
import Ticker from './utils/Ticker'
import AudioObject from './objects/AudioObject'
import GifRenderObject from './objects/GifRenderObject'
import GifHelper from './utils/GifHelper'
import BaseRenderObject, { BaseRenderConfig } from './objects/BaseRenderObject'
import SpritesheetManager from './SpritesheetManager'
import BaseApplication from './BaseApplication'
import { Live2dRenderObject } from './objects/Live2dRenderObject';


interface ObjectMaps {
  mainline: Array<VideoRenderObject | ImageRenderObject | TransitionRenderObject | GifRenderObject>
  audios: AudioObject[]
  stickers: Array<VideoRenderObject | ImageRenderObject | GifRenderObject | TransitionRenderObject | Live2dRenderObject>
}

interface Layout {
  x: number
  y: number
  width: number
  height: number
}

export default class BasePlayer extends EE {
  private _data: PlayerData

  private _app!: BaseApplication[]

  private _paused = true

  private _waiting = false

  private _forceRenderOnNextId: number | null = null

  private _destroyed = false

  private _lastDate = 0

  private _currentTime = 0

  private _ticker!: Ticker

  _playTicker!: Ticker

  private _objects?: ObjectMaps

  private timeline!: TimelineItem[]

  private _dirty = false

  private _greyMask: PIXI.Sprite = new PIXI.Sprite(PIXI.Texture.WHITE)

  private _previewDuration: number | undefined

  public disableLoading: boolean | undefined

  public gifHelper: GifHelper = GifHelper.getInstance()

  public textureManager = new TextureManager(true)

  public editing: boolean = false

  private spritesheetManager: SpritesheetManager = SpritesheetManager.getInstance()

  public editingObject?: BaseRenderObject<BaseRenderConfig>

  private _updatedMask?: any

  // tslint:disable-next-line: max-line-length
  public static objectMap = new Map<
    string,
    | VideoRenderObject
    | ImageRenderObject
    | GifRenderObject
    | TransitionRenderObject
    | Live2dRenderObject
  >();

  constructor(private options: PlayerOptions) {
    super()

    this._data = options.data
    this._app = this._initPIXIApp()
    this.spritesheetManager.on('loaded', () => {
      if (!this._destroyed) {
        this._initRenderObjects()
        this._render(true)
      }
    })
    this._initRenderObjects()
    this._initTicker()
    this._render(true)
  }

  private get allObjects(): BaseObject[] {
    return [].concat(...Object.values(this._objects || {}))
  }

  /**
   * 获取总时长
   */
  public get duration() {
    const { timeline } = this
    if (this._previewDuration) return this._previewDuration
    if (!timeline.length) return 0
    return timeline[timeline.length - 1].endTime
  }

  /**
   * 初始化 PIXI Application
   */
  private _initPIXIApp(): BaseApplication[] {
    const { options, _greyMask: greyMask } = this

    const { mainData, subData } = formatData(options.data)

    const apps = []
    apps.push(new BaseApplication({
      data: mainData,
      player: this,
      previewSpeed: options.speedForPlay || 1,
    }, options, true))

    if (options.subCanvas) {
      apps.push(new BaseApplication({
        data: subData,
        player: this,
        previewSpeed: options.speedForPlay || 1,
      }, options, false))
    }

    // 蒙版遮罩的初始化
    greyMask.alpha = 0.7
    greyMask.width = options.width
    greyMask.height = options.height
    greyMask.interactive = true

    return apps
  }

  /**
   * 初始化 Objects
   */
  private _initRenderObjects() {
    if (this.editing) return // 如果在编辑状态，不做初始化
    const { _data: data, textureManager, allObjects } = this
    this._previewDuration = data.previewDuration
    allObjects && allObjects.forEach(object => object.destroy())
    this._removeLoadingEvents()

    textureManager.startGC()

    const mainline: ObjectMaps['mainline'] = []
    const audios: ObjectMaps['audios'] = []
    const stickers: ObjectMaps['stickers'] = []

    this._app.forEach(app => {
      const objects = app.initRenderObjects()
      mainline.push(...objects.mainline)
      audios.push(...objects.audios)
      stickers.push(...objects.stickers)
    })

    this._objects = {
      mainline,
      audios,
      stickers,
    }
    this.timeline = preprocessing(this._data.mainline)
    this._addLoadingEvents()

    textureManager.finishGC()
  }

  /**
   * 获取当前时间
   */
  public get currentTime() {
    return this._currentTime
  }

  /**
   * 设置当前时间
   * @param time
   */
  public set currentTime(time: number) {
    time = clamp(0, time, this.duration)
    if (this._waiting) {
      // 强制改变时间后，需要去掉 waiting 状态
      this._waiting = false
      this.emit('canplay')
    }

    this._currentTime = time
    this._lastDate = Date.now()

    // 用于当needSeekLastFrame为true时 画面seek到最后一个画面 (解决最后一帧是黑帧的问题)
    if (!!this.options.needSeekLastFrame && time + 0.04 >= this.duration) {
      this._currentTime = roundFloat(this.duration - 0.04)
    }
    this._render(true)
    this.emit('timeupdate', time)
  }

  public play() {
    if (!this._paused) return

    // 如果在结尾处1帧执行 play() 开始播放，直接跳到开头去
    // todo 暂时把0.04 -> 0.05 修复视频无法重复播放的问题
    if (this.currentTime + 0.05 >= this.duration) {
      this.currentTime = 0
    }

    this._paused = false
    this._resumeTicker()
  }

  public pause() {
    if (this._paused) return

    this._paused = true
    this._pauseTicker()
    this._render(true)

    this.emit('pause')
  }

  public editMask(id: string) {
    if (this.editing) return

    const targetObject = this.allObjects.find(obj => obj.config.id === id) as BaseRenderObject<BaseRenderConfig>
    if (!targetObject) return false

    const { sprite, mask } = targetObject
    if (!sprite || !mask) return false

    this.editingObject = targetObject
    try {
      targetObject.addCopy('mask')
    } catch (e) {
      return false
    }

    this.editing = true
    this._updatedMask = undefined

    // 在最上层的应用上操作mask
    const targetApp = this._app[this._app.length - 1]
    targetApp.stage.addChild(this._greyMask)

    const editFinishedHandler = () => {
      // 更新完成，发送更新数据
      if (!this.editing) return
      this.emit('maskEdited', {
        id,
        layout: {
          x: sprite.x - sprite.width / 2,
          y: sprite.y - sprite.height / 2,
          width: sprite.width,
          height: sprite.height,
        },
        mask: {
          ...this._updatedMask,
          layout: {
            x: targetObject.mask!.x,
            y: targetObject.mask!.y,
            width: targetObject.mask!.width,
            height: targetObject.mask!.height,
          },
        },
      })
      this.editing = false
      targetApp.stage.removeChild(this._greyMask)
      ticker.stop()
    }
    this.once('maskEditFinished', editFinishedHandler)
    // 解决闭包问题
    this._greyMask.removeListener('click')
    this._greyMask.once('click', editFinishedHandler)
    // 这里改变了对象的对应app，目前没关系，因为修改后会重新初始化
    // 如果初始化逻辑变更，需要注意处理这里的逻辑
    targetApp.stage.addChild(targetObject.container)

    const ticker = new Ticker(() => {
      this._app.forEach(app => app.appRender(false, this._currentTime))
    }, {
      FPS: this.options.FPS || 25,
    })

    ticker.start()
  }

  public updateMaskedCopy(rect: any, mask?: any) {
    const { editingObject } = this
    if (!editingObject) return

    if (!editingObject.copy) {
      try {
        editingObject.addCopy('mask')
      } catch (e) {
        return
      }
    }
    const { sprite, copy } = editingObject
    const update = {
      x: rect.x + rect.width / 2,
      y: rect.y + rect.height / 2,
      width: rect.width,
      height: rect.height,
    }
    Object.assign(sprite, update)
    Object.assign(copy, update)

    if (mask) {
      this._updatedMask = mask
      // 如果mask的layout有变化 也更新
      Object.assign(editingObject.mask!, mask.layout)
      if (mask.options?.preset === 'brightness') {
        editingObject.updateBrightnessFilter(mask.options?.reverse ?? false)
      }
    }
  }

  public get paused() {
    return this._paused
  }

  /**
   * 更新播放器数据
   * @param data
   */
  public setData(data: PlayerData) {
    this._data = data
    const { mainData, subData } = formatData(data)
    this._app.forEach(app => {
      if (app.isMain) {
        app.setData(mainData)
      } else {
        app.setData(subData)
      }
    })
    this._initRenderObjects()

    if (this.currentTime > this.duration) {
      this.currentTime = this.duration
      this.emit('timeupdate', this.duration)
    }
    this._render(true)
  }

  /**
   * 重设尺寸
   * 因为 Video/Image/Transition 均有尺寸对齐的操作，重新处理不太方便
   * 所以简单粗暴地重新 init 元素
   * @param size
   */
  public resize(width: number, height: number) {
    this._app.forEach(app => app.resizeRender(width, height))
    this._initRenderObjects()
  }

  /**
   * 销毁播放器
   */
  public destroy() {
    if (this._destroyed) return

    this._removeLoadingEvents()
    this._ticker.stop()
    this._app.forEach(app => app.appDestroy())
    this.allObjects.forEach(object => object.destroy())
    this.textureManager.destroy()
    this.gifHelper.destroy()
    if (this._forceRenderOnNextId != null) {
      cancelAnimationFrame(this._forceRenderOnNextId)
    }
    this._destroyed = true
  }

  /**
   * 截图 => Base64
   */
  public snapshot() {
    if (!this.options.preserveDrawingBuffer) {
      console.warn('截图需要开启 preserveDrawingBuffer 参数')
    }

    return this._app[0].view.toDataURL()
  }

  private _tick(time: number) {
    time = Math.min(time, this.duration)
    this._currentTime = time

    this.emit('timeupdate', time)

    if (time === this.duration) {
      this._paused = true
      this._pauseTicker()

      this.emit('end')
      this.emit('pause')
    }
  }

  /**
   * 初始化 Ticker
   */
  private _initTicker() {
    this._ticker = new Ticker(date => {
      const speedBase = (!!this.options.speedForPlay) ? this.options.speedForPlay : 1;
      if (!this._waiting) {
        this._tick(((date - this._lastDate) / 1000) * speedBase + this._currentTime)
      }

      this._lastDate = date
      this._render()
    }, {
      FPS: this.options.FPS || 25,
    })
    this._playTicker = new Ticker(() => {
      this._app.forEach(app => app.render())
    }, {
      FPS: this.options.FPS || 25,
    })
  }

  private _pauseTicker() {
    this._ticker.stop()
  }

  private _resumeTicker() {
    this._lastDate = Date.now()
    this._ticker.start()
  }

  _onWaiting = (videoObject: VideoRenderObject | GifRenderObject) => {
    const activeTransition = this._findTransitionAt(this._currentTime)

    if (!activeTransition && videoObject.active) {
      this._waiting = true
      this.emit('waiting')
    }
  }

  /**
   * TODO 应该根据视频元素的播放时间重新设置播放器时间
   */
  _onCanplay = (videoObject: VideoRenderObject | GifRenderObject) => {
    if (videoObject.active) {
      this._waiting = false
      this._lastDate = Date.now()
      this.emit('canplay')
    }
  }

  _onLayout = (object: VideoRenderObject, layout: Layout) => {
    if (object.active && object.config.id) {
      this.emit('layout', object.config.id, layout)
    }
  }

  _onSubCanplayOrLoaded = () => {
    if (this._paused) this._forceRenderOnNext()
  }

  /**
   * 判断某个时间点是否有转场进行中
   * @param time
   */
  private _findTransitionAt(time: number) {
    return this.timeline.find(item => {
      return (
        item.startTime <= time + 0.0001 &&
        item.endTime > time + 0.0001 &&
        item.data.type === 'transition'
      )
    })
  }

  private _addLoadingEvents() {
    const { _objects } = this
    _objects && _objects.mainline.forEach(object => {
      if (object instanceof VideoRenderObject) {
        object.on('waiting', this._onWaiting)
        object.on('seeking', this._onWaiting)
        object.on('canplay', this._onCanplay)
      }

      if (object instanceof GifRenderObject) {
        object.on('waiting', this._onWaiting)
        object.on('canplay', this._onCanplay)
      }

      object.on('update', this._onSubCanplayOrLoaded)
      object.on('layout', this._onLayout)
    })

    _objects && _objects.stickers.forEach(object => {
      object.on('update', this._onSubCanplayOrLoaded)
      object.on('layout', this._onLayout)
    })
  }

  private _removeLoadingEvents() {
    const { _objects } = this
    _objects && _objects.mainline.forEach(object => {
      if (object instanceof VideoRenderObject) {
        object.off('waiting', this._onWaiting)
        object.off('seeking', this._onWaiting)
        object.off('canplay', this._onCanplay)
      }

      if (object instanceof GifRenderObject) {
        object.off('waiting', this._onWaiting)
        object.off('canplay', this._onCanplay)
      }

      object.off('update', this._onSubCanplayOrLoaded)
      object.off('layout', this._onLayout)
    })

    _objects && _objects.stickers.forEach(object => {
      object.off('update', this._onSubCanplayOrLoaded)
      object.off('layout', this._onLayout)
    })
  }

  /**
   * 预加载下 N 个视频，并将这些视频的 currentTime 设为开始播放的时间
   * 由于没测量具体性能损耗，暂时将 _preloadNext 函数节流到 3s 每次
   * @param currentIndex 当前的 object 在 _objects 中的下标
   */
  private _preloadNextFrom = throttle((currentIndex: number) => {
    const { _objects } = this
    if (!_objects) return

    const { mainline } = _objects
    let n = 3

    for (let i = currentIndex + 1; i < mainline.length; i++) {
      const object = mainline[i]

      if (object instanceof VideoRenderObject) {
        object.preloadAndSeekStart()

        if (--n === 0) {
          return
        }
      }
    }
  }, 800)

  /**
   * 这个方法将在下个 Frame 执行 render
   * 如果同时调用多次 _forceRenderOnNext 只执行一次
   */
  private _forceRenderOnNext() {
    if (this._dirty) return

    this._dirty = true

    this._forceRenderOnNextId = requestAnimationFrame(() => {
      this._dirty = false
      this._render(true)
    })
  }

  private _render(force = false) {
    const { _currentTime, _objects } = this
    if (!_objects) return

    // 当前播放的视频/图片 ID
    let lastCurrentMainIndex = -1

    _objects.mainline.forEach((object, index) => {
      object.sync(_currentTime, force)
      if (
        object.active &&
        (
          object instanceof ImageRenderObject ||
          object instanceof VideoRenderObject ||
          object instanceof GifRenderObject
        )
      ) {
        lastCurrentMainIndex = index
      }
    })

    _objects.audios.forEach(object => {
      object.sync(_currentTime, force)
    })

    _objects.stickers.forEach(object => {
      object.sync(_currentTime, force)
    })

    if (lastCurrentMainIndex !== -1) {
      this._preloadNextFrom(lastCurrentMainIndex)
    }

    this._app.forEach(app => app.appRender(force, _currentTime))
  }
}
