import $ from 'jquery'
import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { useDispatch } from 'react-redux'
import useStateRef from 'react-usestateref'
import { create_UUID, getCountString, isNumber } from '../../base/base'
import { Const_Libs } from '../../const/Const_Libs'
import { changeRootFolder, setActiveControl } from '../../reducer_action/BaseMapActionReducer'
import {
  arrayInsert,
  findCotByUUidCot,
  findMidLatLong,
  reRenderMap
} from '../../map/RootFunction'
import { BASE_COT } from '../../const/Const_Obj'
export const enableModalNhapSoLuongChenCot = () => {
  $('.modal-nhap-so-luong-cot').removeClass('d-none').addClass('d-block')
}
export const disabledModalNhapSoLuongChenCot = () => {
  $('.modal-nhap-so-luong-cot').removeClass('d-block').addClass('d-none')
}
export const ModalNhapSoLuongChenCot = () => {
  const dispatch = useDispatch()
  const list_root_folder = useSelector(state => state.baseMap.list_root_folder)
  const state_sua_cot = useSelector(state => state.baseMap.state_sua_cot)
  const [state_sua_cot_ref, set_state_sua_cot_ref, get_state_sua_cot_ref] =
    useStateRef(state_sua_cot)
  const [cotDau, setCotDau] = useState(null)
  const [cotCuoi, setCotCuoi] = useState(null)
  const [isSelectingStart, setIsSelectingStart] = useState(false)
  const [isSelectingEnd, setIsSelectingEnd] = useState(false)
  const [showDropdownDau, setShowDropdownDau] = useState(false)
  const [showDropdownCuoi, setShowDropdownCuoi] = useState(false)
  
  // Lấy danh sách cột trong folder hiện tại
  const getListCot = () => {
    const folder = list_root_folder.find(f => f.uuid_folder === state_sua_cot.uuid_folder)
    if (!folder) return []
    
    return folder.list_group_duong_va_cot.filter(item => item.type === 'cot')
  }
  
  const listCot = getListCot()
  const handleSubmit = event => {
    event.preventDefault()
    if (!cotDau || !cotCuoi) {
      Const_Libs.TOAST.error('Vui lòng chọn cột đầu và cột cuối')
      return
    }
    
    const soLuong = parseInt($('#soLuongChenCot').val())
    if (soLuong < 1) {
      Const_Libs.TOAST.error('Số lượng cột phải lớn hơn 0')
      return
    }
    
    handleChenCotBetweenPoints(
      list_root_folder,
      cotDau,
      cotCuoi,
      cotDau.uuid_folder,
      soLuong
    )
    Const_Libs.TOAST.success('Chèn cột thành công.')
    disabledModalNhapSoLuongChenCot()
    setCotDau(null)
    setCotCuoi(null)
  }
  const handleChenCotBetweenPoints = (
    list_root_folder_local,
    cotDau_local,
    cotCuoi_local,
    uuid_folder_local,
    so_luong_chen_cot_local
  ) => {
    /**
     * Xử lý chèn cột giữa 2 cột đã chọn
     * @param cotDau_local - cột đầu tiên
     * @param cotCuoi_local - cột cuối cùng  
     * @param uuid_folder_local - id của folder
     * @param so_luong_chen_cot_local - số lượng cột muốn chèn
     */
    
    // Tìm index của 2 cột trong danh sách
    let indexDau = -1
    let indexCuoi = -1
    
    console.log('Debug chèn cột:')
    console.log('uuid_folder_local:', uuid_folder_local)
    console.log('cotDau_local:', cotDau_local)
    console.log('cotCuoi_local:', cotCuoi_local)
    
    list_root_folder_local.forEach(item_root => {
      if (item_root.uuid_folder === uuid_folder_local) {
        console.log('Found folder:', item_root.folder_name)
        item_root.list_group_duong_va_cot.forEach((item, index) => {
          if (item.type === 'cot' && item.uuid_cot === cotDau_local.uuid_cot) {
            indexDau = index
            console.log('Found indexDau:', indexDau)
          }
          if (item.type === 'cot' && item.uuid_cot === cotCuoi_local.uuid_cot) {
            indexCuoi = index
            console.log('Found indexCuoi:', indexCuoi)
          }
        })
      }
    })
    
    console.log('Final indexDau:', indexDau, 'indexCuoi:', indexCuoi)
    
    if (indexDau === -1 || indexCuoi === -1) {
      Const_Libs.TOAST.error('Không tìm thấy vị trí chèn. indexDau: ' + indexDau + ', indexCuoi: ' + indexCuoi)
      return
    }
    
    if (indexDau >= indexCuoi) {
      Const_Libs.TOAST.error('Cột đầu phải đứng trước cột cuối trong danh sách')
      return
    }
    
    // Tính toán tọa độ các cột cần chèn
    const arr_coor = [
      {
        longitude: parseFloat(cotDau_local.coor[0]),
        latitude: parseFloat(cotDau_local.coor[1])
      },
      {
        longitude: parseFloat(cotCuoi_local.coor[0]),
        latitude: parseFloat(cotCuoi_local.coor[1])
      }
    ]
    
    const rs_list_cot_chen = findMidLatLong(arr_coor, so_luong_chen_cot_local + 2)
    
    // Tạo tên cột mới dựa trên tên cột đầu
    let name = cotDau_local.name.trim()
    let count = getCountString(name, '').split('').reverse().join('')
    let pos = count.length
    if (isNumber(count)) {
      count = parseInt(count) + 1
    }
    
    // Chèn các cột vào giữa
    list_root_folder_local.forEach(item_root => {
      if (item_root.uuid_folder === uuid_folder_local) {
        for (let i = 0; i < rs_list_cot_chen.length; i++) {
          const newCot = {
            ...BASE_COT,
            ...cotDau_local,
            coor: [
              rs_list_cot_chen[i].longitude,
              rs_list_cot_chen[i].latitude
            ],
            uuid_cot: create_UUID(),
            name: name.slice(0, name.length - pos) + '' + count,
            active_cot: true,
            type: 'cot',
            uuid_folder: uuid_folder_local
          }
          
          item_root.list_group_duong_va_cot = arrayInsert(
            item_root.list_group_duong_va_cot,
            indexDau + 1 + i,
            newCot
          )
          count++
        }
      }
    })
    
    // Cập nhật số thứ tự các cột phía sau
    list_root_folder_local.forEach(item_root => {
      if (item_root.uuid_folder === uuid_folder_local) {
        for (let j = indexCuoi + rs_list_cot_chen.length; j < item_root.list_group_duong_va_cot.length; j++) {
          const item = item_root.list_group_duong_va_cot[j]
          if (item.type === 'duong') continue
          
          let name_tg = item.name.trim()
          let count_tg = getCountString(name_tg, '').split('').reverse().join('')
          let pos_tg = count_tg.length
          
          if (isNumber(count_tg)) {
            let newCount = parseInt(count_tg) + rs_list_cot_chen.length
            item.name = name_tg.slice(0, name_tg.length - pos_tg) + '' + newCount
          }
        }
      }
    })
    
    dispatch(changeRootFolder([...list_root_folder_local]))
    reRenderMap([...list_root_folder_local])
  }

  const handleChenCot = (
    list_root_folder_local,
    item,
    uuid_folder_local,
    so_luong_chen_cot_local
  ) => {
    /**
     * Xử lý chèn cột
     * @param item - là cái cột mà mình định chèn
     * @param uuid_folder_local - id của folder
     * @author XHieu
     */

    let name = item.name.trim()
    let count = getCountString(name, '').split('').reverse().join('')
    let pos = count.length
    if (isNumber(count)) {
      count = parseInt(count) + 1
    }
    let arr_coor = []
    let index_local = 0
    // lấy ra điểm đầu và điểm cuối để chèn các cột vào giữa
    let check_last_cot = false
    list_root_folder_local.map(item_root => {
      if (item_root.uuid_folder == uuid_folder_local) {
        for (let i = 0; i < item_root.list_group_duong_va_cot.length; i++) {
          let item_duong_cot = item_root.list_group_duong_va_cot[i]
          if (
            item_duong_cot.type == 'cot' &&
            item_duong_cot.uuid_cot == item.uuid_cot
          ) {
            index_local = i

            if (index_local == item_root.list_group_duong_va_cot.length - 1) {
              Const_Libs.TOAST.error(
                'Vị trí cần chèn không hợp lệ. Bạn không thể chèn dưới cột cuối cùng'
              )
              check_last_cot = true
              return
            }
            arr_coor.push({
              longitude: parseFloat(item_duong_cot.coor[0]),
              latitude: parseFloat(item_duong_cot.coor[1])
            })
            arr_coor.push({
              longitude: parseFloat(
                item_root.list_group_duong_va_cot[i + 1].coor[0]
              ),
              latitude: parseFloat(
                item_root.list_group_duong_va_cot[i + 1].coor[1]
              )
            })
            return
          }
        }
        return
      }
    })
    if (check_last_cot) {
      // nếu mà chọn cột cuối để chèn thì ngắt luôn
      // vì không biết được cột kết thúc
      return
    }
    // lấy ra danh sách tọa độ của các cột cần chèn
    let rs_list_cot_chen = findMidLatLong(arr_coor, so_luong_chen_cot_local)
    // lấy ra thông tin cột
    let cot = {
      ...findCotByUUidCot(
        uuid_folder_local,
        list_root_folder_local,
        item.uuid_cot
      ),
      active_cot: true,
      type: 'cot',
      uuid_folder: uuid_folder_local,
      action: false
    }
    // tiến hành chèn số cột vào vị trí index_local
    for (let i = 0; i < list_root_folder_local.length; i++) {
      if (list_root_folder_local[i].uuid_folder == uuid_folder_local) {
        for (let j = 0; j < rs_list_cot_chen.length; j++) {
          // chèn vào vị trí index_local+1
          list_root_folder_local[i].list_group_duong_va_cot = arrayInsert(
            list_root_folder_local[i].list_group_duong_va_cot,
            index_local + 1,
            {
              ...BASE_COT,
              cot: cot.cot,
              src_icon: cot.src_icon,
              coor: [
                rs_list_cot_chen[j].longitude,
                rs_list_cot_chen[j].latitude
              ],
              uuid_cot: create_UUID(),
              name: name.slice(0, name.length - pos) + '' + count,
              active_cot: true,
              type: 'cot',
              uuid_folder: uuid_folder_local,
              action: false
            }
          )
          index_local++
          count++
        }
      }
    }
    // thay đổi số thứ tự các cột phía dưới
    for (let i = 0; i < list_root_folder_local.length; i++) {
      if (list_root_folder_local[i].uuid_folder == uuid_folder_local) {
        for (
          let j = index_local + 1;
          j < list_root_folder_local[i].list_group_duong_va_cot.length;
          j++
        ) {
          if (
            list_root_folder_local[i].list_group_duong_va_cot[j].type ===
            'duong'
          ) {
            continue
          }
          // chèn vào vị trí index_local+1
          let name_tg =
            list_root_folder_local[i].list_group_duong_va_cot[j].name.trim()
          let count_tg = getCountString(name_tg, '')
            .split('')
            .reverse()
            .join('')
          let pos_tg = count_tg.length
          console.log(pos_tg)
          // nếu tận cùng là số mới thay đổi số thứ tự
          if (isNumber(count_tg)) {
            count_tg = parseInt(count_tg) + 1
            list_root_folder_local[i].list_group_duong_va_cot[j].name =
              name_tg.slice(0, name_tg.length - pos_tg) + '' + count
            count++
          }
        }
      }
    }
    dispatch(changeRootFolder([...list_root_folder_local]))

    // enableFormThemCot()
    // disabledFormsuaCot()
    // dispatch(setStateThemCot({ ...cot }))
    $('.active-control').removeClass('active-gray')
    $('.check-delete-cot').prop('checked', false)
    // dispatch(setStateSuaCot({ ...BASE_COT }))
    // dispatch(setActiveControl('chen_cot'))
  }
  useEffect(() => {
    set_state_sua_cot_ref(state_sua_cot)
    // Set cột được chọn làm cột đầu mặc định
    if (state_sua_cot && state_sua_cot.type === 'cot' && !cotDau) {
      setCotDau(state_sua_cot)
    }
  }, [state_sua_cot])
  
  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = () => {
      setShowDropdownDau(false)
      setShowDropdownCuoi(false)
    }
    if (showDropdownDau || showDropdownCuoi) {
      document.addEventListener('click', handleClickOutside)
      return () => document.removeEventListener('click', handleClickOutside)
    }
  }, [showDropdownDau, showDropdownCuoi])
  return (
    <div
      className='modal d-none form-rj modal-nhap-so-luong-cot'
      id='exampleModal'
      tabIndex={-1}
      role='dialog'
      aria-labelledby='exampleModalLabel'
      aria-hidden='true'
    >
      <div className='modal-dialog' role='document'>
        <div className='modal-content'>
          {/* Header */}
          <div className='modal-header'>
            <p className='modal-title fs-3 text-dark' id='exampleModalLabel'>
              Chèn cột theo số lượng
            </p>
            <button
              type='button'
              className='btn btn-icon btn-sm btn-ghost-secondary'
              data-dismiss='modal'
              aria-label='Close'
              onClick={() => {
                disabledModalNhapSoLuongChenCot()
                setCotDau(null)
                setCotCuoi(null)
              }}
            >
              <i className='tio-clear tio-lg' aria-hidden='true' />
            </button>
          </div>
          {/* End Header */}
          {/* Body */}
          <div className='modal-body'>
            {/*  Form */}
            <form
              className='js-validate'
              onSubmit={event => {
                handleSubmit(event)
              }}
            >
              {/* Chọn cột đầu */}
              <div className='form-group row mb-3'>
                <label className='col-sm-4 fs-5 col-form-label input-label'>
                  Cột đầu tiên
                </label>
                <div className='col-sm-8 position-relative'>
                  <button 
                    type='button'
                    className='btn btn-outline-primary w-100 text-left'
                    onClick={(e) => {
                      e.stopPropagation()
                      setShowDropdownDau(!showDropdownDau)
                      setShowDropdownCuoi(false)
                    }}
                  >
                    {cotDau ? cotDau.name : 'Chọn cột đầu'}
                    <i className='tio-chevron-down float-right'></i>
                  </button>
                  
                  {showDropdownDau && (
                    <div 
                      className='dropdown-menu show'
                      style={{
                        display: 'block',
                        position: 'absolute',
                        width: '100%',
                        maxHeight: '200px',
                        overflowY: 'auto',
                        zIndex: 10000
                      }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {listCot.map(cot => (
                        <a
                          key={cot.uuid_cot}
                          className='dropdown-item'
                          onClick={() => {
                            setCotDau(cot)
                            setShowDropdownDau(false)
                          }}
                          style={{ cursor: 'pointer' }}
                        >
                          {cot.name}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Chọn cột cuối */}
              <div className='form-group row mb-3'>
                <label className='col-sm-4 fs-5 col-form-label input-label'>
                  Cột cuối cùng
                </label>
                <div className='col-sm-8 position-relative'>
                  <button 
                    type='button'
                    className='btn btn-outline-primary w-100 text-left'
                    onClick={(e) => {
                      e.stopPropagation()
                      setShowDropdownCuoi(!showDropdownCuoi)
                      setShowDropdownDau(false)
                    }}
                  >
                    {cotCuoi ? cotCuoi.name : 'Chọn cột cuối'}
                    <i className='tio-chevron-down float-right'></i>
                  </button>
                  
                  {showDropdownCuoi && (
                    <div 
                      className='dropdown-menu show'
                      style={{
                        display: 'block',
                        position: 'absolute',
                        width: '100%',
                        maxHeight: '200px',
                        overflowY: 'auto',
                        zIndex: 10000
                      }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {listCot.map(cot => (
                        <a
                          key={cot.uuid_cot}
                          className='dropdown-item'
                          onClick={() => {
                            setCotCuoi(cot)
                            setShowDropdownCuoi(false)
                          }}
                          style={{ cursor: 'pointer' }}
                        >
                          {cot.name}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Input số lượng */}
              <div className='form-group row mb-3'>
                <label
                  htmlFor='nameLabel'
                  className='col-sm-4 fs-5 col-form-label input-label'
                >
                  Số lượng cột
                </label>
                <div className='col-sm-8 js-form-message'>
                  <input
                    type='number'
                    title='Số lượng phải > 0'
                    min={1}
                    className='form-control'
                    id='soLuongChenCot'
                    placeholder='Nhập số lượng cột muốn chèn'
                    required
                  />
                </div>
              </div>

              <button 
                type='submit' 
                className='btn btn-primary'
                disabled={!cotDau || !cotCuoi}
              >
                Chèn cột
              </button>
            </form>
            {/* End Form */}
          </div>
          {/* End Body */}
        </div>
      </div>
    </div>
  )
}
